#!/usr/bin/env node
// Chạy toàn bộ 15 hạng mục kiểm thử trên máy này và xuất báo cáo PASS / FAIL + coverage → reports/TEST_REPORT.md
//   node scripts/run-all-tests.mjs            (cần: CSDL docker đang chạy cho e2e backend; .env hoặc TEST_DATABASE_URL)
//   node scripts/run-all-tests.mjs --no-browser   bỏ qua stack Docker E2E + Playwright (nhanh hơn)
// Không dùng CSDL production: backend test chỉ chạy trên database *_test; E2E chạy trên stack Docker riêng (cổng 3100).
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const withBrowser = !process.argv.includes("--no-browser");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

/** [hạng mục, thư mục, lệnh] */
const STEPS = [
  ["1. Static analysis — backend (tsc + oxlint)", "backend", `${npm} run typecheck && ${npm} run lint`],
  ["1. Static analysis — frontend (tsc + ESLint)", "frontend", `${npm} run typecheck && ${npm} run lint`],
  ["2 + 14. Unit test backend + coverage", "backend", `${npm} run test:cov`],
  ["2 + 3 + 14. Unit + component test frontend + coverage", "frontend", `${npm} run test:cov`],
  ["4 + 5 + 7 + 8 + 9 + 14. Integration, API, Auth, DB, Security backend + coverage", "backend", `${npm} run test:e2e:cov`],
  ["9. Security — npm audit backend", "backend", `${npm} audit --audit-level=moderate`],
  ["9. Security — npm audit frontend", "frontend", `${npm} audit --audit-level=moderate`],
  ["10. Performance / load (autocannon)", "backend", `${npm} run test:perf`],
  ["12. Regression (LỖI #n)", "backend", `${npm} run test:regression`],
  ["1. Build frontend (next build)", "frontend", `${npm} run build`],
];
if (withBrowser) {
  STEPS.push(
    ["Bật stack Docker E2E (cổng 3100)", ".", "node scripts/e2e-stack.mjs up"],
    ["13. Smoke test (chỉ đọc)", ".", "node scripts/smoke.mjs http://localhost:3100"],
    ["6 + 11. E2E + Accessibility (Playwright + axe)", "e2e", `${npm} test`],
  );
}

const results = [];
for (const [name, dir, cmd] of STEPS) {
  console.log(`\n━━━ ${name}\n$ (${dir}) ${cmd}`);
  const started = Date.now();
  const r = spawnSync(cmd, { cwd: join(root, dir), stdio: "inherit", shell: true });
  results.push({ name, ok: r.status === 0, seconds: Math.round((Date.now() - started) / 1000) });
}
if (withBrowser) spawnSync("node scripts/e2e-stack.mjs down", { cwd: root, stdio: "inherit", shell: true });

const coverage = spawnSync(process.execPath, [join(root, "scripts/coverage-summary.mjs")], { encoding: "utf8" }).stdout;
const failed = results.filter((r) => !r.ok).length;
const report = [
  "# Báo cáo kiểm thử CoffeePOS",
  "",
  `Thời điểm: ${new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} · Node ${process.version}`,
  "",
  `**Kết quả: ${failed ? `❌ ${failed}/${results.length} bước FAIL` : `✅ ${results.length}/${results.length} bước PASS`}**`,
  "",
  "| Hạng mục | Kết quả | Thời gian |",
  "|---|---|---|",
  ...results.map((r) => `| ${r.name} | ${r.ok ? "✅ PASS" : "❌ FAIL"} | ${r.seconds}s |`),
  "",
  coverage,
  "",
  "Chi tiết: `backend/coverage/*/index.html`, `frontend/coverage/index.html`, `backend/reports/perf.json`, `e2e/reports/html/index.html`.",
].join("\n");

mkdirSync(join(root, "reports"), { recursive: true });
writeFileSync(join(root, "reports/TEST_REPORT.md"), report);
console.log(`\n${report}\n\n→ reports/TEST_REPORT.md`);
process.exit(failed ? 1 : 0);
