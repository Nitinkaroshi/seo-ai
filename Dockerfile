# Multi-stage build. The workers image needs Playwright's browser deps, so we
# extend Microsoft's official Playwright image. The API image is plain Node (smaller).

# --- API image ---
FROM node:18-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 4000
CMD ["node", "server.js"]

# --- Workers image (Playwright pre-installed) ---
FROM mcr.microsoft.com/playwright:v1.46.0-jammy AS workers
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
CMD ["node", "workers.js"]
