#!/usr/bin/env node
// Bật / tắt stack Docker riêng cho E2E (docker-compose.yml + docker-compose.e2e.yml, project "coffeepos-e2e").
//   node scripts/e2e-stack.mjs up     → build + chạy, chờ healthy: http://localhost:3100
//   node scripts/e2e-stack.mjs down   → dừng và xóa (CSDL trên tmpfs nên mất sạch)
// Mật khẩu CSDL và JWT_SECRET sinh ngẫu nhiên mỗi lần, chỉ nằm trong biến môi trường của lệnh docker (không ghi file).
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const action = process.argv[2];
const compose = ["compose", "-p", "coffeepos-e2e", "-f", "docker-compose.yml", "-f", "docker-compose.e2e.yml"];

const env = {
  ...process.env,
  POSTGRES_DB: "coffeepos_e2e",
  POSTGRES_USER: "coffeepos",
  POSTGRES_PASSWORD: process.env.E2E_POSTGRES_PASSWORD ?? randomBytes(18).toString("hex"),
  JWT_SECRET: process.env.E2E_JWT_SECRET ?? randomBytes(32).toString("hex"),
  DB_PORT: process.env.E2E_DB_PORT ?? "5435",
  BACKEND_PORT: process.env.E2E_BACKEND_PORT ?? "4100",
  FRONTEND_PORT: process.env.E2E_FRONTEND_PORT ?? "3100",
  COOKIE_SECURE: "false",
  SEED_ON_START: "true",
};

const args = {
  up: [...compose, "up", "-d", "--build", "--wait", "--wait-timeout", "300"],
  down: [...compose, "down", "-v", "--remove-orphans"],
  logs: [...compose, "logs", "--tail", "200"],
}[action];

if (!args) {
  console.error("Dùng: node scripts/e2e-stack.mjs up | down | logs");
  process.exit(2);
}

const r = spawnSync("docker", args, { cwd: root, env, stdio: "inherit" });
if (r.status === 0 && action === "up") console.log(`\nStack E2E sẵn sàng: http://localhost:${env.FRONTEND_PORT}`);
process.exit(r.status ?? 1);
