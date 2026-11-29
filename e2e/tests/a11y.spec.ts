// Accessibility: quét axe-core (WCAG 2.1 A + AA) từng màn hình, kể cả hộp thoại.
// Chặn lỗi mức "serious" / "critical"; lỗi nhẹ hơn chỉ ghi vào báo cáo (đính kèm JSON).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { addToCart, login } from "./helpers";

async function scan(page: Page, name: string) {
  // Chờ hết hiệu ứng CSS (nút có class `transition`): đo giữa chừng sẽ ra màu sai
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  await test.info().attach(`axe-${name}.json`, { body: JSON.stringify(result.violations, null, 2), contentType: "application/json" });
  const blocking = result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.impact} · ${v.id}: ${v.help} → ${v.nodes.map((n) => `${n.target.join(" ")} (${n.failureSummary?.replace(/\s+/g, " ")})`).join(", ")}`);
  expect(blocking, `Màn ${name} có lỗi accessibility`).toEqual([]);
}

test("Đăng nhập", async ({ page }) => {
  await page.goto("/login");
  await scan(page, "login");
});

test("Bán hàng + hộp thoại chọn size + giỏ có món", async ({ page }) => {
  await login(page, "thungan1", /\/checkout$/);
  await scan(page, "checkout");
  await page.getByRole("button", { name: /Bạc xỉu/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await scan(page, "size-dialog");
  await page.getByRole("dialog").getByRole("button", { name: "Hủy" }).click();
  await addToCart(page, "Bạc xỉu", "L", 2);
  await page.getByRole("button", { name: "GrabFood" }).click();
  await scan(page, "checkout-cart");
});

test("Hóa đơn", async ({ page }) => {
  await login(page, "thungan1", /\/checkout$/);
  await addToCart(page, "Cà phê sữa", "M");
  await page.getByRole("button", { name: "THANH TOÁN" }).click();
  await expect(page).toHaveURL(/\/receipt\/CP-/);
  await expect(page.getByText("TỔNG CỘNG")).toBeVisible();
  await scan(page, "receipt");
});

test("Quầy pha", async ({ page }) => {
  await login(page, "phache1", /\/bar$/);
  await expect(page.getByRole("heading", { name: /Đơn chờ pha/ })).toBeVisible();
  await scan(page, "bar");
});

test("Kiểm thử (checklist)", async ({ page }) => {
  await login(page, "admin", /\/products$/);
  await page.goto("/test-checklist");
  await expect(page.getByRole("heading", { name: "Tình trạng từng hạng mục" })).toBeVisible();
  await scan(page, "test-checklist");
});

test("Sản phẩm + form sửa món", async ({ page }) => {
  await login(page, "admin", /\/products$/);
  await expect(page.getByRole("table")).toBeVisible();
  await scan(page, "products");
  await page.getByRole("button", { name: "+ Thêm món" }).click();
  await scan(page, "product-form");
});
