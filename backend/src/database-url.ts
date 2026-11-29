// Chuỗi kết nối PostgreSQL: lấy DATABASE_URL nếu có (Docker, CI),
// không thì ghép từ POSTGRES_* + DB_PORT trong .env ở thư mục gốc (chạy backend ngoài Docker, CSDL trong Docker).
export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string | undefined {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (!env.POSTGRES_PASSWORD) return undefined;
  const user = encodeURIComponent(env.POSTGRES_USER ?? 'coffeepos');
  const password = encodeURIComponent(env.POSTGRES_PASSWORD);
  return `postgresql://${user}:${password}@localhost:${env.DB_PORT ?? '5434'}/${env.POSTGRES_DB ?? 'coffeepos'}`;
}
