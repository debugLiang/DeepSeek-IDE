/**
 * dsh-desktop-shell — dsh web 启动器。
 * 解析 dsh 入口（DSH_BIN > PATH > npx），spawn `dsh web --port <port>`，
 * 轮询就绪；Windows 下用 taskkill /T /F 整树结束。
 */
import { spawn, execFile } from 'node:child_process'

export const DEFAULT_PORT = 3089

/** 解析 dsh 可执行文件；返回 { spawnArgs, shell }。 */
function resolveInvocation(port) {
  if (process.env.DSH_BIN) {
    return { cmd: process.env.DSH_BIN, args: ['web', '--port', String(port)], shell: false }
  }
  return { cmd: 'dsh', args: ['web', '--port', String(port)], shell: process.platform === 'win32' }
}

/**
 * 启动 dsh web，返回可变的句柄对象 { pid, alive, kill }。
 * PATH 无 dsh 时（ENOENT）自动回退 `npx -y @deepseek-ai/dsh`，
 * 内部句柄跟随回退后的真实子进程。
 */
export function spawnServer({ port, onLog = () => {} }) {
  let current = null

  const wire = (c, label) => {
    c.stdout?.on('data', (d) => onLog(`[${label}] ${String(d).trimEnd()}`))
    c.stderr?.on('data', (d) => onLog(`[${label}:err] ${String(d).trimEnd()}`))
    c.on('exit', (code, sig) => onLog(`[${label}] 退出 code=${code} sig=${sig}`))
    c.on('error', (error) => {
      if (error.code === 'ENOENT' && !process.env.DSH_BIN) {
        onLog('PATH 中无 dsh，回退 npx -y @deepseek-ai/dsh …')
        const npxLine = `npx -y @deepseek-ai/dsh web --port ${port}`
        current = spawn('cmd.exe', ['/d', '/s', '/c', npxLine], {
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        })
        wire(current, 'dsh(npx)')
      } else {
        onLog(`dsh 启动错误: ${error.message}`)
      }
    })
  }

  const start = (invoke) => {
    // shell 模式（.cmd shim）走 cmd /d /s /c + 固定命令串，避免 Node 24 的
    // "args with shell:true" 弃用警告。裸命令名（PATH 解析）不加引号——
    // /s 会剥离首尾引号，`"dsh"` 会变成 `dsh"` 而找不到；仅路径含空格时加引号。
    if (invoke.shell) {
      const quoted = invoke.cmd.includes(' ') ? `"${invoke.cmd}"` : invoke.cmd
      const cmdLine = `${quoted} ${invoke.args.join(' ')}`
      const c = spawn('cmd.exe', ['/d', '/s', '/c', cmdLine], {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        env: { ...process.env, DSH_WEB_PORT_HINT: String(port) },
      })
      wire(c, 'dsh')
      return c
    }
    const c = spawn(invoke.cmd, invoke.args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      shell: false,
      env: { ...process.env, DSH_WEB_PORT_HINT: String(port) },
    })
    wire(c, 'dsh')
    return c
  }

  current = start(resolveInvocation(port))

  return {
    get pid() {
      return current?.pid
    },
    get alive() {
      return current !== null && current.exitCode === null && current.signalCode === null
    },
    kill: () => killTree(current),
  }
}

/** 轮询 `GET /` 直到返回 200。 */
export async function waitReady(port, { timeoutMs = 90000, log = () => {} } = {}) {
  const url = `http://127.0.0.1:${port}/`
  const deadline = Date.now() + timeoutMs
  let tried = 0
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2500) })
      if (res.status === 200) {
        log(`就绪（第 ${tried} 次探测）`)
        return url
      }
    } catch {
      /* 未就绪，继续 */
    }
    tried += 1
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`dsh web 在 ${Math.round(timeoutMs / 1000)}s 内未就绪 (${url})`)
}

/** 整树结束 dsh 子进程（Windows taskkill /T /F，POSIX 信号组）。 */
export async function killTree(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  if (process.platform === 'win32') {
    await new Promise((resolve) => {
      execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], () => resolve())
    })
    return
  }
  child.kill('SIGTERM')
  await new Promise((resolve) => {
    const t = setTimeout(() => {
      if (child.exitCode === null) child.kill('SIGKILL')
      resolve()
    }, 3000)
    child.once('exit', () => { clearTimeout(t); resolve() })
  })
}
