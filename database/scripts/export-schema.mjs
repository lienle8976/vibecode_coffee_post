#!/usr/bin/env node
// Ghép các migration Prisma (backend/prisma/migrations/*/migration.sql, theo thứ tự) thành database/schema.sql:
// một file SQL đầy đủ để đọc, review, hoặc import vào công cụ vẽ ERD. Gồm cả ràng buộc CHECK viết tay.
//   node database/scripts/export-schema.mjs           → ghi lại database/schema.sql
//   node database/scripts/export-schema.mjs --check   → thoát mã 1 nếu schema.sql lệch với migration (dùng trong test / CI)
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const migrationsDir = join(root, "backend", "prisma", "migrations");
const target = join(root, "database", "schema.sql");

const migrations = readdirSync(migrationsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(migrationsDir, d.name, "migration.sql")))
  .map((d) => d.name)
  .sort();

const header = [
  "-- =====================================================================",
  "-- CoffeePOS — schema PostgreSQL đầy đủ (FILE SINH TỰ ĐỘNG, KHÔNG SỬA TAY)",
  "-- Nguồn: backend/prisma/migrations/*/migration.sql (ghép theo thứ tự).",
  "-- Đổi cấu trúc: sửa backend/prisma/schema.prisma → npm run db:migrate -- --name <ten>",
  "--             → node database/scripts/export-schema.mjs",
  "-- =====================================================================",
  "",
].join("\n");

const body = migrations
  .map((name) => {
    const sql = readFileSync(join(migrationsDir, name, "migration.sql"), "utf8").replace(/\r\n/g, "\n").trim();
    return `-- ---------------------------------------------------------------------\n-- Migration: ${name}\n-- ---------------------------------------------------------------------\n${sql}\n`;
  })
  .join("\n");

const content = `${header}\n${body}`;

if (process.argv.includes("--check")) {
  const current = existsSync(target) ? readFileSync(target, "utf8").replace(/\r\n/g, "\n") : "";
  if (current !== content) {
    console.error("database/schema.sql lệch với migration. Chạy: node database/scripts/export-schema.mjs");
    process.exit(1);
  }
  console.log(`database/schema.sql khớp ${migrations.length} migration.`);
} else {
  writeFileSync(target, content);
  console.log(`Đã ghi database/schema.sql từ ${migrations.length} migration.`);
}
