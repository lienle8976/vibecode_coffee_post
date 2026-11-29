# Image backend CoffeePOS (NestJS + Prisma). Build từ docker-compose.yml ở thư mục gốc.
# Cấu hình (DATABASE_URL, JWT_SECRET…) truyền bằng biến môi trường lúc chạy, KHÔNG có .env trong image.

# ---------- 1. Build ----------
FROM node:24-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# prisma generate → nest build (dist/), rồi bỏ thư viện chỉ dùng khi phát triển
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

# ---------- 2. Image chạy ----------
FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production \
    PORT=4000
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
# Prisma CLI cần schema + migrations + config để chạy `migrate deploy` lúc khởi động
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/prisma.config.ts ./
COPY --from=build --chown=node:node /app/src/database-url.ts ./src/database-url.ts
COPY --chown=node:node docker-entrypoint.sh ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:4000/api/health >/dev/null || exit 1
ENTRYPOINT ["sh", "./docker-entrypoint.sh"]
