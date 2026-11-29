// Hàm dùng chung cho test Playwright.
import { expect, type Page } from "@playwright/test";

export const PASSWORD = "123456"; // mật khẩu tài khoản mẫu (seed của stack E2E)

/** Đăng nhập qua giao diện và chờ tới trang chính của vai trò. */
export async function login(page: Page, username: string, home: RegExp) {
  await page.goto("/login");
  await page.getByLabel("Tên đăng nhập").fill(username);
  await page.getByLabel("Mật khẩu").fill(PASSWORD);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page).toHaveURL(home);
}

/** Ở màn Bán hàng: chạm món → chọn size → tăng số lượng → Thêm vào đơn. */
export async function addToCart(page: Page, name: string, size: "S" | "M" | "L", qty = 1) {
  await page.getByRole("button", { name: new RegExp(name) }).first().click();
  const dialog = page.getByRole("dialog", { name });
  await dialog.getByRole("button", { name: new RegExp(`^${size}`) }).click();
  for (let i = 1; i < qty; i++) await dialog.getByRole("button", { name: "Thêm 1 ly" }).click();
  await dialog.getByRole("button", { name: "Thêm vào đơn" }).click();
  await expect(dialog).toBeHidden();
}
