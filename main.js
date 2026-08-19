/**
 * dsh-desktop-shell — Electron 主进程。
 *
 * 零侵入：不修改 web profile。启动时 spawn 现有的 `dsh web --port <port>`
 * （默认 3089），窗口内嵌该页面；插件目录变化 → 重启服务 + 重载窗口；
 * 托盘常驻，退出才停服务。
 *
 * 桌面化：无边框窗口（frame:false）+ macOS 风格自定义标题栏（preload 注入），
 * 托盘可切换 5 套桌面图标。
 */
import { app, BrowserWindow, Tray, Menu, shell, nativeImage, ipcMain, nativeTheme } from 'electron'
import { homedir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnServer, waitReady, DEFAULT_PORT } from './launcher.js'
import { watchPluginDirs } from './watcher.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.DSH_SHELL_PORT || DEFAULT_PORT)
const ICONS = ['deepseek', 'blue', 'dark', 'gradient', 'green', 'rainbow']
let currentIcon = 'deepseek'

function defaultWatchDirs() {
  const home = process.env.DSH_HOME ?? path.join(homedir(), '.dsh')
  const base = path.join(home, 'profiles', 'web', 'node_modules')
  return [path.join(base, 'dsh-workbench')]
}

let win = null
let tray = null
let child = null
let readyUrl = null
let booting = false

/** 显示一个本地状态页（启动中/重启中/错误）。 */
function showStatus(title, detail) {
  const url = `file://${path.join(__dirname, 'status.html')}?t=${encodeURIComponent(title)}&d=${encodeURIComponent(detail ?? '')}`
  win.loadURL(url)
}

function iconPath(name, size) {
  return path.join(__dirname, 'assets', 'icons', `${name}-${size}.png`)
}

/** 切换托盘 + 窗口图标。 */
function applyIcon(name) {
  if (!ICONS.includes(name)) return
  currentIcon = name
  tray?.setImage(nativeImage.createFromPath(iconPath(name, 16)))
  win?.setIcon(nativeImage.createFromPath(iconPath(name, 256)))
}

function createWindow() {
  const frameless = process.env.DSH_SHELL_FRAME !== '1'
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    show: false,
    title: 'DeepSeek IDE',
    frame: frameless,
    roundedCorners: true,
    autoHideMenuBar: true,
    icon: iconPath('deepseek', 256),
    ...(frameless
      ? {
          titleBarStyle: 'hidden',
          titleBarOverlay: { color: '#1c1c1e', symbolColor: '#c8c8c8', height: 40 },
        }
      : {}),
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
      spellcheck: false,
    },
  })
  win.setTitle('DeepSeek IDE')
  win.once('ready-to-show', () => win.show())

  // 外链一律交给系统浏览器；限制只能停留在本机 dsh 页面
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`http://127.0.0.1:${PORT}`) || url.startsWith('file://')) return
    event.preventDefault()
    if (/^https?:/.test(url)) shell.openExternal(url)
  })

  // 最大化状态同步给标题栏
  const sendMax = () => win?.webContents.send('win:maximized', win.isMaximized())
  win.on('maximize', sendMax)
  win.on('unmaximize', sendMax)

  // 关窗隐藏到托盘（仅真正退出时关闭）
  win.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault()
      win.hide()
    }
  })
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(iconPath('deepseek', 16)))
  tray.setToolTip('DSH Desktop')
  rebuildTrayMenu()
  tray.on('click', () => {
    if (win.isVisible()) win.focus()
    else win.show()
  })
}

function rebuildTrayMenu() {
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示/隐藏窗口', click: () => (win.isVisible() ? win.hide() : win.show()) },
      { label: '在系统浏览器打开', click: () => shell.openExternal(readyUrl ?? `http://127.0.0.1:${PORT}`) },
      {
        label: '桌面图标',
        submenu: ICONS.map((name) => ({
          label: name,
          type: 'radio',
          checked: name === currentIcon,
          click: () => applyIcon(name),
        })),
      },
      { type: 'separator' },
      { label: '重启服务', click: () => bootServer(true) },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          app.isQuitting = true
          app.quit()
        },
      },
    ]),
  )
}

/** 窗口控制 IPC（来自 preload 标题栏）。 */
function wireIpc() {
  ipcMain.on('win:close', () => {
    app.isQuitting = true
    win.close()
  })
  ipcMain.on('win:minimize', () => win.minimize())
  ipcMain.on('win:maximize-toggle', () => {
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
}

/** 启动/重启 dsh 服务并加载窗口。 */
async function bootServer(restart = false) {
  if (booting) return
  booting = true
  try {
    if (restart) {
      console.log('[dsh-shell] 重启服务…')
      await child?.kill()
      child = null
      showStatus('正在重启服务…', '插件文件发生变化，正在重启 dsh。')
    } else {
      showStatus('正在启动 dsh…', '正在准备本地服务，首次启动可能需要十几秒。')
    }
    child = spawnServer({
      port: PORT,
      onLog: (line) => console.log('[dsh-shell]', line),
    })
    const url = await waitReady(PORT, {
      timeoutMs: 120000,
      log: (line) => console.log('[dsh-shell]', line),
    })
    readyUrl = url
    win.loadURL(url)
  } catch (error) {
    console.error('[dsh-shell] 启动失败:', error)
    showStatus('启动失败', error.message)
  } finally {
    booting = false
  }
}

app.whenReady().then(() => {
  // 深色主题：强制 prefers-color-scheme: dark，DSH 页面（system 偏好时）跟随深色
  nativeTheme.themeSource = 'dark'

  wireIpc()
  createWindow()
  createTray()

  const watchSpec = process.env.DSH_SHELL_WATCH
  const watchDirs = watchSpec ? watchSpec.split(';').map((s) => s.trim()).filter(Boolean) : defaultWatchDirs()
  watchPluginDirs(watchDirs, () => bootServer(true))

  bootServer(false)
})

// 托盘常驻：所有窗口关闭不退出（Windows/macOS 行为一致）
app.on('window-all-closed', () => {
  /* 保持托盘运行 */
})

app.on('before-quit', async () => {
  app.isQuitting = true
  await child?.kill()
})
