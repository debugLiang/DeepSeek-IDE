# DeepSeek IDE

零侵入的 Electron 桌面壳：把现有的 `dsh web` profile（全部插件/配置/数据原样）嵌入桌面窗口。
不修改 web profile 的任何内容；桌面 = 同一个 dsh 服务的窗口。

## 特性

- **深色 IDE 风**：无边框窗口 + 深色毛玻璃标题栏（标题 DeepSeek IDE），右上角系统原生深色窗口按钮，标准圆角
- **官方 Logo 图标**：默认 DeepSeek 官方鱼 Logo（深蓝渐变底），托盘可切换 6 套候选图标
- **热更新**：客户端插件保存即页面内热替换（client-hmr）；宿主端插件变化 → 自动重启服务 + 重载窗口
- **托盘常驻**：显示/隐藏、在浏览器打开、桌面图标切换、重启服务、退出（退出才停服务）
- **零影响**：web profile 零改动，数据（`$DSH_HOME` / `workbench.db`）与浏览器版共享

## 快速开始

```sh
npm install        # 首次下载 Electron（国内可用 ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/）
npm start          # 启动：自动起 dsh web → 深色窗口 → 托盘
```

## 打包 exe

```sh
# 国内网络建议先设置镜像
$env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
npm run dist       # 产出 NSIS 安装包 + 便携版（release/ 目录）
```

## 配置（环境变量）

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `DSH_BIN` | 自动 | dsh 可执行文件路径；未设置按 PATH → `npx -y @deepseek-ai/dsh` |
| `DSH_SHELL_PORT` | `3089` | 桌面版 dsh web 端口（与浏览器版 3080 并存） |
| `DSH_SHELL_WATCH` | `$DSH_HOME/profiles/web/node_modules/dsh-workbench` | 插件目录；变化触发"重启服务+重载窗口" |
| `DSH_SHELL_FRAME` | `1`（无边框） | 设为 `1` 回退系统原生标题栏 |

## 热更新

| 改动 | 生效方式 |
| --- | --- |
| 客户端插件 `lib/client.js` | 页面内即时热替换（client-hmr）；`Ctrl+R` 兜底 |
| 宿主端插件 `lib/index.js` | 自动重启 dsh + 重载窗口（约 5–15 秒） |
| 手动 | 托盘"重启服务"；`Ctrl+R` 刷新页面 |

## 目录结构

```
dsh-desktop-shell/
├── main.js          # 主进程：窗口/托盘/深色主题/重启编排
├── launcher.js      # dsh 启动器（DSH_BIN>PATH>npx + 就绪轮询 + 整树清理）
├── watcher.js       # 插件目录监听 → 自动重启
├── preload.js       # 深色标题栏注入（无三色灯，右侧原生按钮）
├── status.html      # 启动/重启/错误状态页（深色）
├── assets/
│   ├── icons/       # 6 套图标（deepseek 官方 logo 为默认）
│   └── deepseek-icon.svg   # 官方 logo 图标源文件
├── demo/titlebar-demo.html # 桌面样式定稿 Demo
└── release/         # electron-builder 产物
```

## 边界

- 浏览器版(3080)与桌面版(3089)可同时运行，避免同时编辑同一篇工作台笔记
- 深色主题通过 `nativeTheme.themeSource='dark'` 强制（DSH 外观偏好为 system 时跟随）；若你在 DSH 设置里显式选了浅色，以你的设置为准
