# ==============================================================================
# Metasol Backend - Production Multi-Stage Dockerfile
# ==============================================================================

# Stage 1: Build & Dependencies
FROM node:22-alpine AS dependencies
WORKDIR /app

# Install security updates
RUN apk update && apk upgrade && rm -rf /var/cache/apk/*

COPY backend/package*.json ./
RUN npm ci --omit=dev

# Stage 2: Minimal Production Runtime
FROM node:22-alpine AS runner
WORKDIR /app

# Add dumb-init for proper signal handling (PID 1)
RUN apk add --no-cache dumb-init

ENV NODE_ENV=production
ENV PORT=5000

# Copy production dependencies, backend source, and landing page
COPY --from=dependencies /app/node_modules ./node_modules
COPY backend/package*.json ./
COPY backend/src/ ./src/
COPY index.html ./public/index.html
COPY assets ./public/assets
COPY robots.txt ./public/robots.txt
COPY sitemap.xml ./public/sitemap.xml

# Ensure SQLite data directory exists and set ownership to unprivileged node user
RUN mkdir -p ./data && chown -R node:node /app

# Switch to non-root user
USER node

EXPOSE 5000

# Health check
HEALTHCHECK --interval=20s --timeout=5s --retries=3 \
  CMD node -e "fetch('http://localhost:5000/api/v1/health/liveness').then(r => r.ok ? process.exit(0) : process.exit(1)).catch(() => process.exit(1))"

ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "src/server.js"]
