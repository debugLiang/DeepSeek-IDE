# DeepSeek IDE

零侵入的 Electron 桌面壳：把现有的 `dsh web` profile（全部插件/配置/数据原样）嵌入桌面窗口。
不修改 web profile 的任何内容；桌面 = 同一个 dsh 服务的窗口。

## 特性

- **深色 IDE 风**：深色主题、标准窗口框架、三个原生窗口按钮、空标题栏（无遮挡）
- **官方 Logo 图标**：默认 DeepSeek 官方鱼 Logo（蓝底白图标，透明圆角），托盘可切换 6 套候选图标
- **桌面专属行为**：内嵌页面通过 `window.dshShell` 标记识别桌面端——工作台插件据此默认关闭右侧详情栏（浏览器版不受影响）
- **热更新**：客户端插件保存即页面内热替换（client-hmr）；宿主端插件变化 → 自动重启服务 + 重载窗口
- **托盘常驻**：显示/隐藏、在浏览器打开、桌面图标切换、重启服务、退出（退出才停服务）
- **零影响**：web profile 零改动，数据（`$DSH_HOME` / `workbench.db`）与浏览器版共享

## 下载安装（新电脑/分发）

从 [GitHub Releases](https://github.com/debugLiang/DeepSeek-IDE/releases/latest) 直接下载：

- `DeepSeek-IDE-0.1.0-setup-x64.exe` — 安装版（推荐，桌面快捷方式）
- `DeepSeek-IDE-0.1.0-portable-x64.exe` — 便携版（免安装）

> 桌面端 exe 不捆绑 dsh，新机器仍需装 Node + dsh + web profile 插件，见下方「新电脑安装指南」。

## 快速开始（本机开发）

```sh
npm install        # 首次下载 Electron（国内：$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"）
npm start          # 启动：自动起 dsh web → 深色窗口 → 托盘
```

## 新电脑安装指南（换电脑 / 分发给他人）

> 桌面端 exe **不捆绑 dsh**，需要新机器上有 Node + dsh + web profile 插件。
> 源码内已备好一键脚本与模板：`setup/` 目录。

### 三步完成

**第 1 步：装 Node.js 和 dsh**

```powershell
# 安装 Node.js LTS：https://nodejs.org
npm install -g @deepseek-ai/dsh
```

**第 2 步：准备 web profile（全部插件）**

```powershell
cd <DeepSeek-IDE 源码目录>\setup
powershell -ExecutionPolicy Bypass -File setup.ps1
# 脚本会：建 profile 目录 → 拷贝 package.json / cordis.patch.yml /
# pnpm-workspace.yaml 模板 → pnpm 安装全部插件依赖
```

> 私有仓库（`dsh-workbench`、`dsh-theme`、`dsh-drag-and-drop`、`dsh-plugin-console`）
> 首次拉取会弹出 GitHub 登录，用账号授权一次即可。

**第 3 步：拷贝数据 + 安装桌面端**

```powershell
# 1) 把旧电脑整个 C:\Users\<你>\.dsh 拷到新电脑相同位置
#    （sessions/ 会话、storages/workbench.db 工作台数据、settings.yaml；
#     可跳过 profiles\ 目录，第 2 步会重建）
# 2) 运行 DeepSeek-IDE-0.1.0-setup-x64.exe 安装
# 3) 双击桌面快捷方式 "DeepSeek IDE" 启动
```

### 完成后的效果

- 深色主题、标准窗口、三个原生按钮、官方 Logo 图标
- 全部插件可用：工作台 / 主题 / better-sidebar / 终端 / MCP 设置 / 拖拽 / 控制台
- 数据无缝：同一批会话、同一份 `workbench.db` 笔记
- 桌面端默认不打开右侧详情栏

### 常见问题

| 问题 | 解决 |
| --- | --- |
| 桌面端提示找不到 dsh | 确认 `npm i -g @deepseek-ai/dsh` 已装；或设环境变量 `DSH_BIN` 指向 dsh 可执行文件 |
| 端口 3089 被占用 | 设置 `DSH_SHELL_PORT=xxxx` 换端口 |
| 工作台数据没看到 | 确认 `storages\workbench.db` 已拷到新电脑 `C:\Users\<你>\.dsh\storages\` |
| 插件更新 | `cd $env:USERPROFILE\.dsh\profiles\web && pnpm update dsh-workbench` 后重启桌面端 |

## 打包 exe

```sh
# 国内网络建议先设置镜像
$env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR = "https://npmmirror.com/mirrors/electron-builder-binaries/"
npm run dist       # 产出 NSIS 安装包 + 便携版（release/ 目录）
```

产物：`release\DeepSeek-IDE-0.1.0-setup-x64.exe`（安装版）/ `DeepSeek-IDE-0.1.0-portable-x64.exe`（便携版）

## 配置（环境变量）

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `DSH_BIN` | 自动 | dsh 可执行文件路径；未设置按 PATH → `npx -y @deepseek-ai/dsh` |
| `DSH_SHELL_PORT` | `3089` | 桌面版 dsh web 端口（与浏览器版 3080 并存） |
| `DSH_SHELL_WATCH` | `$DSH_HOME/profiles/web/node_modules/dsh-workbench` | 插件目录；变化触发"重启服务+重载窗口" |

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
├── preload.js       # 最小 preload：暴露 window.dshShell（无 UI 注入）
├── status.html      # 启动/重启/错误状态页（深色）
├── assets/
│   ├── icons/       # 6 套图标（deepseek 官方 logo 为默认，透明圆角）
│   └── deepseek-icon.svg   # 官方 logo 图标源文件
├── demo/titlebar-demo.html # 桌面样式定稿 Demo
├── setup/           # 新电脑一键准备脚本 + web profile 模板 + 指南
└── release/         # electron-builder 产物
```

## 边界

- 浏览器版(3080)与桌面版(3089)可同时运行，避免同时编辑同一篇工作台笔记
- 深色主题通过 `nativeTheme.themeSource='dark'` 强制（DSH 外观偏好为 system 时跟随）；若你在 DSH 设置里显式选了浅色，以你的设置为准
- exe 未签名，首次运行 SmartScreen 提示"未知发布者"属正常（更多信息 → 仍要运行）
