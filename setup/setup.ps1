# DeepSeek IDE 新电脑一键准备脚本（web profile 模板 + 依赖安装）
# 用法：powershell -ExecutionPolicy Bypass -File setup.ps1
$ErrorActionPreference = 'Stop'

Write-Host '=== DeepSeek IDE 新电脑准备 ===' -ForegroundColor Cyan

# 1. 检查 dsh
if (-not (Get-Command dsh -ErrorAction SilentlyContinue)) {
    Write-Host '[1/4] 未找到 dsh，正在全局安装 @deepseek-ai/dsh ...' -ForegroundColor Yellow
    npm install -g @deepseek-ai/dsh
    if ($LASTEXITCODE -ne 0) { throw 'dsh 安装失败' }
} else {
    Write-Host '[1/4] dsh 已存在' -ForegroundColor Green
}

# 2. 建 profile 目录
$homeDir = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $env:USERPROFILE '.dsh' }
$profileDir = Join-Path $homeDir 'profiles\web'
New-Item -ItemType Directory -Path $profileDir -Force | Out-Null
Write-Host "[2/4] profile 目录就绪: $profileDir" -ForegroundColor Green

# 3. 拷贝模板
$tmpl = Join-Path $PSScriptRoot 'profiles\web'
foreach ($f in @('package.json', 'cordis.patch.yml', 'pnpm-workspace.yaml')) {
    Copy-Item (Join-Path $tmpl $f) $profileDir -Force
}
Write-Host '[3/4] 模板已拷贝（package.json / cordis.patch.yml / pnpm-workspace.yaml）' -ForegroundColor Green

# 4. 安装插件依赖
Write-Host '[4/4] 安装插件依赖（首次需 GitHub 授权，约 1-2 分钟）...' -ForegroundColor Yellow
dsh plugin --profile web install
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败，请重试或检查网络' }
Write-Host '=== 完成！请记得把旧电脑的 .dsh 数据（sessions / storages / settings.yaml）拷贝过来 ===' -ForegroundColor Cyan
Write-Host '=== 然后安装 DeepSeek-IDE-0.1.0-setup-x64.exe 并启动 ===' -ForegroundColor Cyan
