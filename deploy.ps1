# ==============================================================================
# Metasol AI - Production System Deployment Engine (PowerShell)
# ==============================================================================

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host "         METASOL AI - ENTERPRISE PRODUCTION DEPLOYMENT          " -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
$envPath = Join-Path $scriptRoot ".env"

# 1. Generate Secure Production .env if missing
if (-not (Test-Path $envPath)) {
    Write-Host "==> Generating fresh production .env configuration with secure credentials..." -ForegroundColor Yellow
    $jwtSecret = [System.Guid]::NewGuid().ToString("N") + [System.Guid]::NewGuid().ToString("N")
    $adminApiKey = [System.Guid]::NewGuid().ToString("N")
    $postgresPass = [System.Guid]::NewGuid().ToString("N").Substring(0, 16)
    $adminPass = [System.Guid]::NewGuid().ToString("N").Substring(0, 12)

    @"
NODE_ENV=production
PORT=5000
APP_NAME="Metasol AI Automation Engine"
APP_VERSION=1.0.0

# -- Security Credentials --
JWT_SECRET=$jwtSecret
JWT_EXPIRES_IN=24h
ADMIN_API_KEY=$adminApiKey
ADMIN_EMAIL=admin@mettasolenergy.com
ADMIN_INITIAL_PASSWORD=$adminPass

# -- PostgreSQL Database --
POSTGRES_DB=metasol_prod
POSTGRES_USER=metasol
POSTGRES_PASSWORD=$postgresPass
DATABASE_URL=postgresql://metasol:${postgresPass}@postgres:5432/metasol_prod

# -- Redis Cache --
REDIS_URL=redis://redis:6379/0

# -- CORS Domain --
CORS_ORIGIN=https://mettasolenergy.com

# -- Rate Limiting --
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
INQUIRY_RATE_LIMIT_MAX=10

# -- Notifications --
NOTIFICATION_EMAIL=contact@mettasolenergy.com
"@ | Out-File -FilePath $envPath -Encoding utf8

    Write-Host "? Secure .env generated with cryptographic tokens." -ForegroundColor Green
    Write-Host "  Admin Email:    admin@mettasolenergy.com" -ForegroundColor Cyan
    Write-Host "  Admin Password: $adminPass" -ForegroundColor Cyan
    Write-Host "  Admin API Key:  $adminApiKey" -ForegroundColor Cyan
}

# 2. Check Deployment Mode (Docker vs Native Node)
if (Get-Command docker -ErrorAction SilentlyContinue) {
    Write-Host "`n==> Docker detected! Starting production stack (Nginx + Backend + Postgres + Redis)..." -ForegroundColor Yellow
    docker compose -f docker-compose.prod.yml up -d --build
    Write-Host "? Metasol Production Stack running with Nginx reverse proxy!" -ForegroundColor Green
    Write-Host "  Public Gateway: http://localhost:80" -ForegroundColor Cyan
    Write-Host "  Health Status:  http://localhost:80/api/v1/health" -ForegroundColor Cyan
} else {
    Write-Host "`n==> Docker not in PATH. Falling back to local Node.js runtime..." -ForegroundColor Yellow
    $backendDir = Join-Path $scriptRoot "backend"
    Set-Location $backendDir

    if (-not (Test-Path "node_modules")) {
        Write-Host "==> Installing dependencies..." -ForegroundColor Yellow
        npm install
    }

    Write-Host "==> Running automated verification test suite..." -ForegroundColor Yellow
    npm test

    Write-Host "`n?? Starting Metasol Backend on http://localhost:5000..." -ForegroundColor Green
    npm start
}
