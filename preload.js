/**
 * dsh-desktop-shell — preload：注入 DeepSeek IDE 风格深色标题栏。
 *
 * 无边框窗口（titleBarStyle:hidden）+ Windows 原生深色窗口按钮（右上角，
 * titleBarOverlay）。这里只注入：
 * - 左侧 40px 高的拖拽条（覆盖边栏品牌区），深色半透明 + 毛玻璃；
 * - "DeepSeek IDE" 标题文字；
 * - 双击拖拽条最大化。
 * 无三色灯；其余区域 pointer-events:none，页面完全可交互。
 */
const { contextBridge, ipcRenderer } = require('electron')

function installTitleBar() {
  if (document.documentElement.hasAttribute('data-dsh-shell-titlebar')) return
  document.documentElement.setAttribute('data-dsh-shell-titlebar', '')

  const host = document.createElement('div')
  host.style.cssText =
    'position:fixed;top:0;left:0;height:40px;z-index:2147483000;pointer-events:none;'
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = `
    <style>
      .bar {
        position: absolute; top: 0; left: 0; right: 150px; height: 40px;
        display: flex; align-items: center; padding: 0 14px;
        -webkit-app-region: drag; pointer-events: auto;
        background: linear-gradient(180deg, rgba(24,24,26,.92), rgba(24,24,26,.78));
        -webkit-backdrop-filter: blur(18px) saturate(150%);
        backdrop-filter: blur(18px) saturate(150%);
        border-bottom: 1px solid rgba(255,255,255,.06);
        user-select: none;
      }
      .title {
        font-size: 12.5px; font-weight: 500; letter-spacing: .02em;
        color: rgba(255,255,255,.6);
      }
    </style>
    <div class="bar">
      <span class="title">DeepSeek IDE</span>
    </div>`

  const bar = shadow.querySelector('.bar')
  bar.addEventListener('dblclick', () => ipcRenderer.send('win:maximize-toggle'))

  document.documentElement.appendChild(host)
}

contextBridge.exposeInMainWorld('dshShell', {
  platform: process.platform,
})

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', installTitleBar)
} else {
  installTitleBar()
}
