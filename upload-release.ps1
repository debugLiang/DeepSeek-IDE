# DeepSeek IDE — 上传 exe 到 GitHub Release v0.1.0
$ErrorActionPreference = 'Stop'
$cred = "protocol=https`nhost=github.com`n" | git credential fill 2>$null
$pw = ($cred | Select-String '^password=')
if (-not $pw) { throw '无法获取 GitHub 凭据' }
$token = $pw.ToString().Substring(9)
$headers = @{ Authorization = "Bearer $token"; 'User-Agent' = 'pwsh'; Accept = 'application/vnd.github+json' }
$base = 'https://uploads.github.com/repos/debugLiang/DeepSeek-IDE/releases/373187651/assets'
$files = @(
  'DeepSeek-IDE-0.1.0-setup-x64.exe',
  'DeepSeek-IDE-0.1.0-portable-x64.exe'
)
foreach ($f in $files) {
  $path = Join-Path (Join-Path $PSScriptRoot 'release') $f
  Write-Host "上传 $f ..."
  try {
    $uri = $base + '?name=' + $f
    $up = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/octet-stream' -InFile $path -TimeoutSec 900
    Write-Host "  OK: $($up.name) $([math]::Round($up.size / 1MB, 1)) MB"
  } catch {
    Write-Host "  失败: $($_.Exception.Message)"
  }
}
$token = $null
Write-Host '上传结束'
