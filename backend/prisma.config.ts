// Cấu hình Prisma CLI (generate, migrate, seed).
// Prisma 7 không tự đọc .env → nạp bằng Node (không ghi đè biến đã có). Trong Docker không có file .env, biến đến từ compose.
import { defineConfig } from 'prisma/config';
import { databaseUrl } from './src/database-url.js';

for (const file of ['.env', '../.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* không có file → dùng biến môi trường sẵn có */
  }
}

const url = databaseUrl(); // `prisma generate` không cần kết nối CSDL nên có thể chưa có

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx src/seed.ts',
  },
  ...(url && { datasource: { url } }),
});
