FROM nginx:1.27-alpine

# Remove default configuration
RUN rm -f /etc/nginx/conf.d/default.conf

# Copy production reverse proxy config
COPY production.conf /etc/nginx/conf.d/techkilla.conf

# Expose ports
EXPOSE 80 443

# Health check
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/api/v1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
