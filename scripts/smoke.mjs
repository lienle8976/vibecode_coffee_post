#!/usr/bin/env node
// Smoke test sau khi deploy / docker compose up: CHỈ ĐỌC, không tạo / sửa dữ liệu → an toàn cho mọi môi trường.
//   node scripts/smoke.mjs [http://localhost:3000]
//   SMOKE_USER=thungan1 SMOKE_PASSWORD=... node scripts/smoke.mjs   → thêm bước đăng nhập + đọc danh sách món
// Thoát mã 1 nếu có bước FAIL. Có thử lại vài lần để chờ container khởi động xong.
const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];

async function step(name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ bước: name, kết_quả: "PASS", ms: Date.now() - started });
  } catch (e) {
    results.push({ bước: name, kết_quả: "FAIL", ms: Date.now() - started, lỗi: e instanceof Error ? e.message : String(e) });
  }
}

function expect(cond, message) {
  if (!cond) throw new Error(message);
}

async function waitForHealth(retries = Number(process.env.SMOKE_RETRIES ?? 12)) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return res;
      if (i >= retries) return res;
    } catch (e) {
      if (i >= retries) throw e;
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

await step("GET /api/health → 200, db ok", async () => {
  const res = await waitForHealth();
  expect(res.status === 200, `HTTP ${res.status}`);
  const body = await res.json();
  expect(body.status === "ok" && body.db === "ok", JSON.stringify(body));
});

await step("GET /login → 200 HTML có 'Đăng nhập'", async () => {
  const res = await fetch(`${base}/login`);
  expect(res.status === 200, `HTTP ${res.status}`);
  expect((await res.text()).includes("Đăng nhập"), "thiếu chữ 'Đăng nhập'");
});

await step("GET /api/products khi chưa đăng nhập → 401 (guard đang bật)", async () => {
  const res = await fetch(`${base}/api/products`);
  expect(res.status === 401, `HTTP ${res.status}`);
});

await step("POST /api/orders khi chưa đăng nhập → 401 (LỖI #1 không tái phát)", async () => {
  const res = await fetch(`${base}/api/orders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  expect(res.status === 401, `HTTP ${res.status}`);
});

await step("GET /api/docs-json → OpenAPI 3", async () => {
  const res = await fetch(`${base}/api/docs-json`);
  expect(res.status === 200, `HTTP ${res.status}`);
  expect(String((await res.json()).openapi).startsWith("3"), "không phải OpenAPI 3");
});

if (process.env.SMOKE_USER && process.env.SMOKE_PASSWORD) {
  await step(`Đăng nhập ${process.env.SMOKE_USER} + GET /api/products`, async () => {
    const login = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: process.env.SMOKE_USER, password: process.env.SMOKE_PASSWORD }),
    });
    expect(login.status === 200, `login HTTP ${login.status}`);
    const cookie = (login.headers.get("set-cookie") ?? "").split(";")[0];
    const res = await fetch(`${base}/api/products`, { headers: { cookie } });
    expect(res.status === 200, `products HTTP ${res.status}`);
    const body = await res.json();
    expect(Array.isArray(body.products) && body.products.length > 0, "không có món nào");
    expect(body.sizeSurcharge?.L === 6000, `phụ thu L = ${body.sizeSurcharge?.L}`);
  });
}

console.log(`\nSmoke test: ${base}`);
console.table(results);
const failed = results.filter((r) => r.kết_quả === "FAIL").length;
console.log(failed ? `❌ ${failed}/${results.length} bước FAIL` : `✅ ${results.length}/${results.length} bước PASS`);
process.exit(failed ? 1 : 0);
