#!/usr/bin/env node
// Phục hồi CSDL từ file sao lưu (.dump của backup.mjs). GHI ĐÈ toàn bộ dữ liệu hiện có của database đích.
//   node database/scripts/restore.mjs <file.dump> --xac-nhan [--container coffeepos_db]
// Nên: sao lưu bản hiện tại trước → docker compose stop backend → phục hồi → docker compose start backend.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const file = args.find((a) => a.endsWith(".dump"));
const container = args.includes("--container") ? args[args.indexOf("--container") + 1] : "coffeepos_db";

if (!file || !existsSync(file)) {
  console.error("Dùng: node database/scripts/restore.mjs <file.dump> --xac-nhan [--container <tên>]");
  process.exit(2);
}
if (!args.includes("--xac-nhan")) {
  console.error(`⚠️  Lệnh này GHI ĐÈ toàn bộ dữ liệu trong container ${container} bằng ${file}.`);
  console.error("   Sao lưu bản hiện tại trước (node database/scripts/backup.mjs), rồi chạy lại kèm --xac-nhan.");
  process.exit(2);
}

// --clean --if-exists: xóa đối tượng cũ rồi tạo lại; --single-transaction: lỗi giữa chừng thì không đổi gì
const r = spawnSync(
  "docker",
  ["exec", "-i", container, "sh", "-c", 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --single-transaction'],
  { input: readFileSync(file), stdio: ["pipe", "inherit", "inherit"] },
);
if (r.status !== 0) {
  console.error("❌ Phục hồi thất bại — dữ liệu cũ giữ nguyên (chạy trong một transaction).");
  process.exit(1);
}
console.log(`✅ Đã phục hồi ${file} vào ${container}. Khởi động lại backend: docker compose restart backend`);
