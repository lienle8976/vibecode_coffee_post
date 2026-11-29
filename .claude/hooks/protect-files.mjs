// Hook PreToolUse (Edit|Write|MultiEdit): chặn Claude sửa file bí mật và file do công cụ sinh ra.
// Exit 2 = chặn thao tác, nội dung stderr được gửi lại cho Claude.
import { basename } from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;

const input = JSON.parse(raw || "{}");
const filePath = String(input.tool_input?.file_path ?? "").replaceAll("\\", "/");
const name = basename(filePath);

const rules = [
  [name.startsWith(".env") && name !== ".env.example", "file biến môi trường chứa bí mật (chỉ được sửa .env.example)"],
  [name === "package-lock.json", "package-lock.json do npm quản lý; hãy dùng npm install"],
  [/\/node_modules\//.test(filePath), "thư mục node_modules do npm quản lý"],
  [/\/src\/generated\/prisma\//.test(filePath), "Prisma Client sinh tự động; sửa prisma/schema.prisma rồi chạy npm run db:generate"],
  [/\/database\/schema\.sql$/.test(filePath), "schema.sql sinh tự động từ migration; sửa backend/prisma rồi chạy node database/scripts/export-schema.mjs"],
  [/\/database\/backups\//.test(filePath), "file sao lưu CSDL chứa dữ liệu thật"],
];

for (const [matched, why] of rules) {
  if (matched) {
    console.error(`Đã chặn sửa ${filePath}: ${why}.`);
    process.exit(2);
  }
}
