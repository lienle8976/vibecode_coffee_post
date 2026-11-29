#!/usr/bin/env node
// Chạy một câu báo cáo trong database/queries/ trên container PostgreSQL, ở chế độ CHỈ ĐỌC.
//   node database/scripts/query.mjs                         → liệt kê các báo cáo
//   node database/scripts/query.mjs doanh-thu-theo-ngay     → chạy trên container coffeepos_db
//   node database/scripts/query.mjs doanh-thu-theo-mon --container coffeepos_e2e_db
// Dùng user / database có sẵn trong biến môi trường của container (không cần đọc .env).
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "queries");
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--container");
const container = args.includes("--container") ? args[args.indexOf("--container") + 1] : "coffeepos_db";
const available = readdirSync(dir).filter((f) => f.endsWith(".sql")).map((f) => f.replace(/\.sql$/, ""));

if (!name || !available.includes(name)) {
  console.log(`Báo cáo có sẵn:\n${available.map((n) => `  - ${n}`).join("\n")}\n\nDùng: node database/scripts/query.mjs <tên> [--container coffeepos_db]`);
  process.exit(name ? 1 : 0);
}

const sql = readFileSync(join(dir, `${name}.sql`), "utf8");
// default_transaction_read_only: lỡ câu SQL có lệnh ghi thì PostgreSQL từ chối
const r = spawnSync(
  "docker",
  [
    "exec", "-i", "-e", "PGOPTIONS=-c default_transaction_read_only=on", container,
    "sh", "-c", 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
  ],
  { input: sql, stdio: ["pipe", "inherit", "inherit"] },
);
process.exit(r.status ?? 1);
