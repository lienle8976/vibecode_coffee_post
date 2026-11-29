// Hook SessionStart: in bối cảnh ngắn về trạng thái dự án; stdout được thêm vào ngữ cảnh của Claude.
import { existsSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const has = (p) => existsSync(join(root, p));
const run = (cmd) => execSync(cmd, { cwd: root, stdio: ["ignore", "pipe", "ignore"], timeout: 5000 }).toString().trim();
const lines = ["[Bối cảnh dự án CoffeePOS — NestJS + Prisma / Next.js / PostgreSQL / Docker]"];

for (const part of ["backend", "frontend"]) {
  if (!has(`${part}/node_modules`)) lines.push(`- ${part}: chưa có node_modules → cd ${part}; npm install`);
}
if (has("backend") && !has("backend/src/generated/prisma")) lines.push("- backend: chưa sinh Prisma Client → npm run db:generate");
if (!has(".env") && has(".env.example")) {
  lines.push("- Chưa có .env ở gốc: nhắc người dùng tự sao chép từ .env.example và điền POSTGRES_PASSWORD, JWT_SECRET (Claude không tạo / đọc .env).");
}

const countSpecs = (dir, suffix) =>
  has(dir) ? readdirSync(join(root, dir), { recursive: true }).filter((f) => String(f).endsWith(suffix) && !String(f).includes("node_modules")).length : 0;
lines.push(
  `- Test (xem TEST_CHECKLIST.md): backend ${countSpecs("backend/src", ".spec.ts")} file unit + ${countSpecs("backend/test", ".e2e-spec.ts")} file e2e + ${countSpecs("backend/test", ".perf-spec.ts")} perf; ` +
    `frontend ${countSpecs("frontend/src", ".test.ts") + countSpecs("frontend/src", ".test.tsx")} file; Playwright ${countSpecs("e2e/tests", ".spec.ts")} file.`,
);
if (!has(".github/workflows")) lines.push("- Chưa có CI (.github/workflows): skill `thiet-lap-ci`.");

try {
  const running = run('docker ps --filter "name=coffeepos_" --format "{{.Names}}:{{.Status}}"');
  lines.push(`- Docker: ${running ? running.split("\n").join(", ") : "chưa chạy container CoffeePOS (docker compose up -d --build)"}`);
} catch {
  lines.push("- Docker: chưa bật Docker Desktop hoặc không gọi được docker.");
}

try {
  const branch = run("git branch --show-current");
  const changed = run("git status --porcelain").split("\n").filter(Boolean).length;
  lines.push(`- Git: nhánh \`${branch || "(detached)"}\`, ${changed} file thay đổi chưa commit.`);
} catch {
  lines.push("- Chưa khởi tạo git (CI cần repo GitHub).");
}

console.log(lines.join("\n"));
