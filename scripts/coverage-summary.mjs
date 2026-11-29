#!/usr/bin/env node
// In bảng coverage (Markdown) từ các file coverage-summary.json của Vitest.
//   node scripts/coverage-summary.mjs                     → in ra màn hình
//   node scripts/coverage-summary.mjs >> $GITHUB_STEP_SUMMARY   (CI)
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = [
  ["Backend · unit", "backend/coverage/unit/coverage-summary.json"],
  ["Backend · e2e (API, auth, integration, DB, security)", "backend/coverage/e2e/coverage-summary.json"],
  ["Frontend · unit + component", "frontend/coverage/coverage-summary.json"],
];

const pct = (m) => `${m.pct.toFixed(1)}% (${m.covered}/${m.total})`;
const lines = ["### Test coverage", "", "| Bộ test | Lines | Statements | Functions | Branches |", "|---|---|---|---|---|"];
let found = 0;
for (const [name, file] of SOURCES) {
  const path = join(root, file);
  if (!existsSync(path)) {
    lines.push(`| ${name} | _chưa chạy_ | | | |`);
    continue;
  }
  const { total } = JSON.parse(readFileSync(path, "utf8"));
  lines.push(`| ${name} | ${pct(total.lines)} | ${pct(total.statements)} | ${pct(total.functions)} | ${pct(total.branches)} |`);
  found++;
}
console.log(lines.join("\n"));
if (!found && process.argv.includes("--strict")) process.exit(1);
