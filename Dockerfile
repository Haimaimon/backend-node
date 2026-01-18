# Stage 1: Base image with Node
FROM node:20-slim AS base

ENV NODE_ENV=production \
    DOCKER_CONTAINER=1

WORKDIR /app

# Install system deps (curl for healthcheck, openssl for prisma, ca-certs)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*


# Stage 2: Dependencies (cached)
FROM base AS dependencies

# Copy only package manifests for caching
COPY package*.json ./

# If you use npm
RUN npm ci


# Stage 3: Build (TS -> dist)
FROM dependencies AS build

# Copy source
COPY . .

# Generate Prisma Client (needs schema.prisma)
RUN npx prisma generate

# Build TypeScript
RUN npm run build


# Stage 4: Production runtime image
FROM base AS production

# Create non-root user
RUN useradd -m -u 1000 appuser

# Copy node_modules + built output + prisma schema/migrations (for runtime/prisma)
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/package*.json ./

# Ownership
RUN chown -R appuser:appuser /app
USER appuser

# Expose port (internal)
EXPOSE 3000

# Health check (adjust path to something that exists)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# Run server
CMD ["node", "dist/server.js"]
