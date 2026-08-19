/**
 * dsh-desktop-shell — preload（最小化）。
 *
 * 只做一件事：通过 contextBridge 暴露 `window.dshShell` 标记，让页面内的
 * 插件（如 dsh-workbench）能识别"当前运行在 DeepSeek IDE 桌面壳中"，从而
 * 启用桌面专属行为（如启动默认关闭右侧详情栏）。
 *
 * 不注入任何 UI（标题栏/按钮都由系统原生窗口框架提供）。
 */
const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('dshShell', {
  platform: process.platform,
  version: '0.1.0',
})
