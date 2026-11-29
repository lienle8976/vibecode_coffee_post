// Đọc và kiểm tra biến môi trường tại MỘT chỗ; code khác import `config`, không đọc process.env lung tung.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { databaseUrl } from './database-url.js';

for (const file of ['.env', '../.env']) {
  try {
    process.loadEnvFile(file); // không ghi đè biến đã có (Docker, CI, test)
  } catch {
    /* không có file */
  }
}

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem .env.example)`);
  return value;
}

const jwtSecret = required('JWT_SECRET', process.env.JWT_SECRET);
if (jwtSecret.length < 32) throw new Error('JWT_SECRET phải dài ít nhất 32 ký tự');

export const config = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: required('DATABASE_URL (hoặc POSTGRES_PASSWORD)', databaseUrl()),
  jwtSecret,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  sessionHours: 12,
  // TEST_CHECKLIST.md ở gốc dự án (màn "Kiểm thử" của chủ quán). Docker: mount read-only + TEST_CHECKLIST_PATH;
  // chạy ở máy: backend/ nằm cạnh file nên tìm ../TEST_CHECKLIST.md
  testChecklistPath:
    process.env.TEST_CHECKLIST_PATH ?? [resolve('TEST_CHECKLIST.md'), resolve('../TEST_CHECKLIST.md')].find((p) => existsSync(p)) ?? resolve('../TEST_CHECKLIST.md'),
} as const;

export const SESSION_COOKIE = 'coffeepos_session';
