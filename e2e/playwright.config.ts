// Playwright: E2E (project "e2e") + accessibility (project "a11y") trên stack Docker riêng.
// Bật stack: npm run stack:up (http://localhost:3100) · chạy: npm test · tắt: npm run stack:down
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3100";

// CHỐT AN TOÀN: test có tạo đơn / sửa giá → chỉ chạy trên máy này (stack E2E), không bao giờ trên máy chủ thật.
const host = new URL(baseURL).hostname;
if (!["localhost", "127.0.0.1"].includes(host)) {
  throw new Error(`E2E chỉ chạy trên stack cục bộ (localhost), không chạy trên ${host}`);
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1, // dùng chung một CSDL: chạy lần lượt để kết quả ổn định
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "reports/html", open: "never" }],
    ["junit", { outputFile: "reports/junit-e2e.xml" }],
    ["json", { outputFile: "reports/results.json" }],
  ],
  use: {
    baseURL,
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "e2e", testMatch: /flows\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 800 } } },
    // Máy thu ngân là màn cảm ứng ngang ~ tablet
    { name: "a11y", testMatch: /a11y\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
});
