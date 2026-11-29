// Chạy MỘT lần trước e2e test: tạo database _test nếu chưa có, chạy migration, xóa dữ liệu cũ, thêm dữ liệu mẫu.
import { execSync } from 'node:child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seed } from '../src/seed-data.js';
import { testDatabaseUrl } from './test-database.js';

export default async function setup() {
  const url = testDatabaseUrl();
  const name = new URL(url).pathname.slice(1);

  // Tạo database test (kết nối vào database "postgres" mặc định của cùng máy chủ)
  const admin = new URL(url);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!rowCount) await client.query(`CREATE DATABASE "${name}"`); // tên đã kiểm bằng regex ở testDatabaseUrl()
  } finally {
    await client.end();
  }

  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await prisma.$executeRawUnsafe('TRUNCATE order_items, orders, products, users RESTART IDENTITY CASCADE');
    await seed(prisma);
  } finally {
    await prisma.$disconnect();
  }
}
