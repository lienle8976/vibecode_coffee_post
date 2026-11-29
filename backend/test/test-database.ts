// Chọn database cho e2e test. CHỐT AN TOÀN: tên database phải kết thúc "_test",
// để test không bao giờ ghi vào database thật.
import { databaseUrl } from '../src/database-url.js';

for (const file of ['.env', '../.env']) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* không có file */
  }
}

export function testDatabaseUrl(): string {
  let url = process.env.TEST_DATABASE_URL;
  if (!url) {
    const main = databaseUrl();
    if (!main) throw new Error('Thiếu TEST_DATABASE_URL (hoặc POSTGRES_PASSWORD trong .env để tự suy ra)');
    const u = new URL(main);
    u.pathname = `${u.pathname.slice(1)}_test`;
    url = u.toString();
  }
  const name = new URL(url).pathname.slice(1);
  if (!/^[a-z0-9_]+_test$/.test(name)) {
    throw new Error(`Database test phải có tên kết thúc "_test" (đang là "${name}")`);
  }
  return url;
}
