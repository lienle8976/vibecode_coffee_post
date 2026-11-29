#!/usr/bin/env node
// Sao lưu CSDL CoffeePOS (pg_dump dạng custom, nén) từ container → database/backups/coffeepos-<ngày-giờ>.dump
//   node database/scripts/backup.mjs                          (container coffeepos_db)
//   node database/scripts/backup.mjs --container <tên>
// Chỉ đọc CSDL, chạy được khi quán đang bán. File backup chứa dữ liệu thật (mã băm mật khẩu, doanh thu):
// KHÔNG commit (đã có trong .gitignore), cất ở nơi an toàn ngoài máy quầy.
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, statSync, unlinkSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const container = args.includes("--container") ? args[args.indexOf("--container") + 1] : "coffeepos_db";

const stamp = new Date()
  .toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }) // "2026-11-29 13:45:10"
  .replace(/[-:]/g, "")
  .replace(" ", "-");
const dir = join(root, "database", "backups");
mkdirSync(dir, { recursive: true });
const file = join(dir, `coffeepos-${stamp}.dump`);

const fd = openSync(file, "w");
const r = spawnSync("docker", ["exec", container, "sh", "-c", 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner'], {
  stdio: ["ignore", fd, "inherit"],
});
closeSync(fd);

if (r.status !== 0) {
  unlinkSync(file);
  console.error(`❌ Sao lưu thất bại (container ${container} có đang chạy không?)`);
  process.exit(1);
}
console.log(`✅ Đã sao lưu: ${relative(root, file)} (${Math.round(statSync(file).size / 1024)} KB)`);
console.log(`   Phục hồi: node database/scripts/restore.mjs ${relative(root, file)} --xac-nhan`);
