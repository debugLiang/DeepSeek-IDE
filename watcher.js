/**
 * dsh-desktop-shell — 插件目录监听器。
 * fs.watch 递归监听指定目录，文件变化（去抖）后触发 onChange → 重启服务。
 */
import { watch, existsSync } from 'node:fs'

export function watchPluginDirs(dirs, onChange, { debounceMs = 400 } = {}) {
  const watchers = []
  let timer = null

  const fire = () => {
    if (timer) return
    timer = setTimeout(() => {
      timer = null
      onChange()
    }, debounceMs)
  }

  for (const dir of dirs) {
    if (!dir) continue
    if (!existsSync(dir)) {
      console.warn(`[dsh-shell] 监听目录不存在，跳过: ${dir}`)
      continue
    }
    try {
      const w = watch(dir, { recursive: true }, (_event, filename) => {
        if (!filename) return
        const name = String(filename)
        if (name.endsWith('.map') || name.startsWith('.')) return
        console.log(`[dsh-shell] 插件文件变化: ${dir}\\${name}`)
        fire()
      })
      watchers.push(w)
      console.log(`[dsh-shell] 已监听: ${dir}`)
    } catch (error) {
      console.warn(`[dsh-shell] 监听失败 ${dir}: ${error.message}`)
    }
  }

  return () => {
    for (const w of watchers) {
      try { w.close() } catch { /* 已关闭 */ }
    }
  }
}
