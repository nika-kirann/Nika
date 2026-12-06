# syntax=docker/dockerfile:1
# Alphabet Rush — single container: Express + Socket.IO + built React app (Koyeb Web Service)

# ---------- 1. Build the React frontend ----------
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------- 2. Install backend production dependencies + Prisma client ----------
FROM node:22-alpine AS backend
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
COPY backend/prisma ./prisma
COPY backend/prisma.config.js ./
# prisma is a production dependency because "prisma migrate deploy" runs at container start.
RUN npm ci --omit=dev --no-audit --no-fund --ignore-scripts \
  && npx prisma generate \
  && npm cache clean --force

# ---------- 3. Runtime ----------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=8000 \
    STATIC_DIR=/app/frontend/dist
WORKDIR /app/backend
COPY --chown=node:node --from=backend /app/backend/node_modules ./node_modules
COPY --chown=node:node backend/package.json backend/prisma.config.js ./
COPY --chown=node:node backend/prisma ./prisma
COPY --chown=node:node backend/src ./src
COPY --chown=node:node --from=frontend /app/frontend/dist /app/frontend/dist
USER node
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" || exit 1
# Apply pending Prisma migrations to Neon, then start the server. "exec" makes node PID 1 so it
# receives SIGTERM from Koyeb directly and shuts down gracefully.
CMD ["sh", "-c", "npx prisma migrate deploy && exec node src/index.js"]
