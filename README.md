# Metasol Energy — Production Web & Backend Platform

Production-ready website, lead capture API, newsletter service, and admin dashboard backend for **Metasol Energy** (`mettasolenergy.com`).

## Architecture

- **Frontend:** Responsive static landing & inquiry portal (`index.html`) wired directly to `/api/v1/inquiries` and `/api/v1/newsletter/subscribe`.
- **Backend API:** Node.js + Express (`backend/src/server.js`) with Helmet security headers, strict CORS, rate limiting, JWT admin authentication, structured JSON logging, and SQLite/PostgreSQL persistence.
- **Reverse Proxy & Containers:** Nginx (`nginx/production.conf`) + Docker Compose (`docker-compose.yml`, `docker-compose.prod.yml`) + multi-arch (`linux/amd64`, `linux/arm64`) GitHub Actions CI/CD (`.github/workflows/`).

## Quick Start (Local)

```bash
cd backend
npm install
npm test
npm start
```

## Production Deployment

1. Configure `.env` from `.env.example` with `CORS_ORIGIN=https://mettasolenergy.com,https://www.mettasolenergy.com`, `JWT_SECRET`, and `ADMIN_API_KEY`.
2. Deploy via Docker Compose (`./deploy.sh`) or Kubernetes (`k8s/clients/metasol/metasol.yaml` in `techkilla-infra`).
