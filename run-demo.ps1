param(
    [switch]$DisableDnsCheck
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$python = Join-Path $root '.venv\Scripts\python.exe'

if (-not (Test-Path -LiteralPath $python)) {
    throw "未找到虚拟环境：$python。请先按 README 创建并安装依赖。"
}

if ($DisableDnsCheck) {
    $env:SENTINEL_ENABLE_DNS_CHECK = 'false'
    Write-Host '演示模式：已临时关闭 DNS 公网校验（仅本次进程生效）。' -ForegroundColor Yellow
}

Push-Location (Join-Path $root 'backend')
try {
    Write-Host 'Sentinel AI 启动中：http://127.0.0.1:8000' -ForegroundColor Cyan
    & $python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
}
finally {
    Pop-Location
}
