# 在新电脑上安装 DeepSeek IDE 桌面端（含全部插件）

> 前提：新电脑能联网；旧电脑的 `C:\Users\<你>\.dsh` 目录可访问（U 盘/网盘/共享）。

## 三步完成

### 第 1 步：装 Node.js 和 dsh

```powershell
# 1) 安装 Node.js LTS：https://nodejs.org（一路下一步）
# 2) 安装 dsh（全局，这样桌面端能找到它）
npm install -g @deepseek-ai/dsh
```

### 第 2 步：准备 web profile（插件）

```powershell
# 进入 setup 目录后执行一键脚本（脚本会：建 profile 目录 → 拷贝 package.json/
# cordis.patch.yml/pnpm-workspace.yaml 模板 → pnpm 安装全部插件依赖）
cd <DeepSeek-IDE 源码目录>\setup
powershell -ExecutionPolicy Bypass -File setup.ps1
```

> 私有仓库（`dsh-workbench`、`dsh-theme`、`dsh-drag-and-drop`、`dsh-plugin-console`）
> 首次拉取时会在终端弹出 GitHub 登录，用 debugLiang@163.com 授权一次即可。

### 第 3 步：拷贝数据 + 安装桌面端

```powershell
# 1) 把旧电脑整个 C:\Users\<你>\.dsh 拷到新电脑相同位置
#    （包含 sessions/ 会话、storages/workbench.db 工作台数据、settings.yaml）
#    注意：可以跳过其中的 profiles\ 目录（会被第 2 步重建）
# 2) 运行 DeepSeek-IDE-0.1.0-setup-x64.exe 完成安装
# 3) 双击桌面快捷方式 "DeepSeek IDE" 启动
```

## 完成后的效果

- 桌面端窗口：深色主题、标准窗口、三个原生按钮、官方 Logo 图标
- 全部插件可用：工作台 / 主题 / better-sidebar / 终端 / MCP 设置 / 拖拽 / 控制台
- 数据无缝：同一批会话、同一份 `workbench.db` 笔记
- 桌面端默认不打开右侧详情栏（浏览器版不受影响）

## 常见问题

| 问题 | 解决 |
|---|---|
| 桌面端提示找不到 dsh | 确认 `npm i -g @deepseek-ai/dsh` 已装；或设置环境变量 `DSH_BIN` 指向 dsh 可执行文件 |
| 端口 3089 被占用 | 设置 `DSH_SHELL_PORT=xxxx` 换端口 |
| 工作台数据没看到 | 确认 `storages\workbench.db` 已拷到新电脑 `C:\Users\<你>\.dsh\storages\` |
| 插件更新 | `cd $env:USERPROFILE\.dsh\profiles\web && pnpm update dsh-workbench` 后重启桌面端 |
