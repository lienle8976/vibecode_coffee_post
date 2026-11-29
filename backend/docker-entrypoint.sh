#!/bin/sh
# Khởi động backend trong Docker: migration → dữ liệu mẫu (nếu bật và CSDL còn trống) → API
set -e

echo "→ Chạy migration"
npx --no-install prisma migrate deploy

if [ "$SEED_ON_START" = "true" ]; then
  echo "→ Kiểm tra dữ liệu mẫu"
  node dist/seed.js
fi

echo "→ Khởi động API"
exec node dist/main.js
