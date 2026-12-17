# =====================================================================
#  SisTran — inicializador para Windows 11 (requer apenas Docker Desktop)
#
#  Uso (PowerShell, na pasta do projeto):
#     powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
#
#  Sobe toda a stack em containers: banco, backend, frontend e Traccar.
#  Nada além do Docker Desktop precisa estar instalado na máquina.
# =====================================================================

$ErrorActionPreference = "Stop"

Write-Host "== SisTran — subindo a stack no Docker ==" -ForegroundColor Cyan

# 1) Docker Desktop instalado e em execução?
try {
    docker info *> $null
} catch {
    Write-Host "Docker nao esta acessivel." -ForegroundColor Red
    Write-Host "Instale o Docker Desktop (com backend WSL2) e ABRA o aplicativo antes de rodar." -ForegroundColor Yellow
    Write-Host "Download: https://www.docker.com/products/docker-desktop/"
    exit 1
}

# 2) Cria o .env a partir do exemplo, se ainda nao existir.
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Criado .env a partir de .env.example." -ForegroundColor Green
}

# 3) Sobe a stack (build + up em segundo plano).
Write-Host "Construindo imagens e subindo containers (pode demorar na 1a vez)..." -ForegroundColor Cyan
docker compose up --build -d

# 4) Cria o usuario admin do Traccar (idempotente; ignora erro se ja existir).
Write-Host "Aguardando o Traccar responder para criar o admin..." -ForegroundColor Cyan
$traccarPronto = $false
for ($i = 0; $i -lt 40; $i++) {
    try {
        Invoke-RestMethod -Uri "http://localhost:8082/api/server" -TimeoutSec 3 *> $null
        $traccarPronto = $true; break
    } catch { Start-Sleep -Seconds 3 }
}
if ($traccarPronto) {
    try {
        Invoke-RestMethod -Method Post -Uri "http://localhost:8082/api/users" `
            -ContentType "application/json" `
            -Body '{"name":"SisTran Admin","email":"admin@sistrans.local","password":"sistrans123"}' *> $null
        Write-Host "Admin do Traccar criado (admin@sistrans.local / sistrans123)." -ForegroundColor Green
    } catch {
        Write-Host "Admin do Traccar ja existia (ok)." -ForegroundColor DarkGray
    }
}

Write-Host ""
Write-Host "== Pronto! ==" -ForegroundColor Green
Write-Host "  Front:    http://localhost:8080   (login: godmin / godsecret)"
Write-Host "  API:      http://localhost:8080/api"
Write-Host "  Traccar:  http://localhost:8082   (so a API e usada pelo sistema)"
Write-Host ""
Write-Host "Para parar:      docker compose down"
Write-Host "Parar e limpar:  docker compose down -v"
