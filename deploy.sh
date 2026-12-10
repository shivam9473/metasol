#!/usr/bin/env bash
# ==============================================================================
# Metasol AI - Production System Deployment Engine (Bash)
# ==============================================================================

set -e

echo "=================================================================="
echo "         METASOL AI - ENTERPRISE PRODUCTION DEPLOYMENT          "
echo "=================================================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 1. Generate Secure .env if missing
if [ ! -f .env ]; then
    echo "==> Generating fresh production .env configuration..."
    JWT_SECRET=$(openssl rand -hex 32 2>/dev/null || cat /proc/sys/kernel/random/uuid | tr -d '-')
    ADMIN_API_KEY=$(openssl rand -hex 16 2>/dev/null || cat /proc/sys/kernel/random/uuid | tr -d '-')
    POSTGRES_PASS=$(openssl rand -hex 12 2>/dev/null || cat /proc/sys/kernel/random/uuid | cut -c1-12)
    ADMIN_PASS=$(openssl rand -hex 8 2>/dev/null || cat /proc/sys/kernel/random/uuid | cut -c1-8)

    cat <<EOF > .env
NODE_ENV=production
PORT=5000
APP_NAME="Metasol AI Automation Engine"
APP_VERSION=1.0.0

# ── Security Credentials ──
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=24h
ADMIN_API_KEY=${ADMIN_API_KEY}
ADMIN_EMAIL=admin@mettasolenergy.com
ADMIN_INITIAL_PASSWORD=${ADMIN_PASS}

# ── PostgreSQL Database ──
POSTGRES_DB=metasol_prod
POSTGRES_USER=metasol
POSTGRES_PASSWORD=${POSTGRES_PASS}
DATABASE_URL=postgresql://metasol:${POSTGRES_PASS}@postgres:5432/metasol_prod

# ── Redis Cache ──
REDIS_URL=redis://redis:6379/0

# ── CORS Domain ──
CORS_ORIGIN=https://mettasolenergy.com

# ── Rate Limiting ──
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
INQUIRY_RATE_LIMIT_MAX=10

# ── Notifications ──
NOTIFICATION_EMAIL=contact@mettasolenergy.com
EOF

    echo "✓ Secure .env generated with random credentials."
    echo "  Admin Email:    admin@mettasolenergy.com"
    echo "  Admin Password: ${ADMIN_PASS}"
    echo "  Admin API Key:  ${ADMIN_API_KEY}"
fi

# 2. Check Docker
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    echo "==> Starting production Docker stack (Nginx + Backend + Postgres + Redis)..."
    docker compose -f docker-compose.prod.yml up -d --build
    echo "✓ Metasol Production Stack running with Nginx reverse proxy!"
    echo "  Public Gateway: http://localhost:80"
    echo "  Health Status:  http://localhost:80/api/v1/health"
else
    echo "==> Docker not detected. Running on local Node.js runtime..."
    cd backend
    if [ ! -d "node_modules" ]; then
        echo "==> Installing dependencies..."
        npm install
    fi
    echo "==> Running automated verification tests..."
    npm test
    echo "🚀 Starting Metasol Backend on http://localhost:5000..."
    npm start
fi
