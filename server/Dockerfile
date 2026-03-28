# ============================================
# Nexus Backend Dockerfile
# ============================================
# Multi-stage build with Alpine for minimal image size

FROM node:18-alpine AS base

# Set working directory
WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy package files first (better layer caching)
COPY package*.json ./

# Production dependencies only
RUN npm ci --only=production && npm cache clean --force

# Copy application source
COPY . .

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs \
    && adduser -S connectsphere -u 1001 -G nodejs

# Switch to non-root user
USER connectsphere

# Expose port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5000/api/health || exit 1

# Start with dumb-init for proper PID 1 behavior
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.js"]
