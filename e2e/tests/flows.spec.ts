// E2E: luồng thật trên trình duyệt → Next.js → NestJS → PostgreSQL (stack Docker riêng).
import { expect, test } from "@playwright/test";
import { addToCart, login } from "./helpers";

test.describe("Một lượt bán (UC01 → UC02 → UC08 → UC10)", () => {
  test("thu ngân bán Bạc xỉu L × 2 + Cà phê đen M → hóa đơn 111.000 đ → pha chế nhận và báo xong", async ({ browser }) => {
    // Thu ngân
    const cashier = await (await browser.newContext()).newPage();
    await login(cashier, "thungan1", /\/checkout$/);
    await addToCart(cashier, "Bạc xỉu", "L", 2);
    await addToCart(cashier, "Cà phê đen", "M", 1);
    await expect(cashier.getByText("Tạm tính").locator("..")).toContainText("111.000 đ");

    const createOrder = cashier.waitForResponse((r) => r.url().endsWith("/api/orders") && r.request().method() === "POST");
    await cashier.getByRole("button", { name: "THANH TOÁN" }).click();
    const response = await createOrder;
    expect(response.status()).toBe(201);
    expect(Object.keys(response.request().postDataJSON().items[0]).sort()).toEqual(["productId", "qty", "size"]); // L1

    await expect(cashier).toHaveURL(/\/receipt\/CP-\d{6}$/);
    const code = cashier.url().split("/").pop() ?? "";
    await expect(cashier.getByText(`Mã: ${code}`)).toBeVisible();
    await expect(cashier.getByText("Bạc xỉu (L)")).toBeVisible();
    await expect(cashier.getByText("TỔNG CỘNG").locator("..")).toContainText("111.000 đ"); // 2 × 41.000 + 29.000

    // Pha chế (phiên riêng, như máy ở quầy pha)
    const barista = await (await browser.newContext()).newPage();
    await login(barista, "phache1", /\/bar$/);
    const card = barista.locator("article", { hasText: code });
    await expect(card).toContainText("2 × Bạc xỉu — L");
    await card.getByRole("button", { name: "Đã pha xong" }).click();
    await expect(card).toBeHidden();
  });

  test("đơn GrabFood kèm mã app hiện trên hóa đơn", async ({ page }) => {
    await login(page, "thungan1", /\/checkout$/);
    await addToCart(page, "Trà đào cam sả", "M");
    await page.getByRole("button", { name: "GrabFood" }).click();
    await page.getByLabel("Mã đơn trên app (tùy chọn)").fill("GF-241128-8231");
    await page.getByRole("button", { name: "THANH TOÁN" }).click();
    await expect(page).toHaveURL(/\/receipt\/CP-/);
    await expect(page.getByText("Nguồn: GrabFood (GF-241128-8231)")).toBeVisible();
  });
});

test.describe("Phân quyền trên giao diện", () => {
  test("chưa đăng nhập mở /checkout → về /login", async ({ page }) => {
    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("pha chế mở /checkout → bị chuyển về /bar; menu không có Bán hàng / Sản phẩm", async ({ page }) => {
    await login(page, "phache1", /\/bar$/);
    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/bar$/);
    await expect(page.getByRole("link", { name: "Bán hàng" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Sản phẩm" })).toHaveCount(0);
  });

  test("LỖI #1 (E2E): gọi thẳng POST /api/orders không cookie → 401, kể cả từ trình duyệt", async ({ request }) => {
    const res = await request.post("/api/orders", { data: { items: [{ productId: 1, size: "M", qty: 1 }] } });
    expect(res.status()).toBe(401);
  });

  test("sai mật khẩu → báo lỗi trên form, vẫn ở /login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Tên đăng nhập").fill("thungan1");
    await page.getByLabel("Mật khẩu").fill("sai-mat-khau");
    await page.getByRole("button", { name: "Đăng nhập" }).click();
    // Tìm trong form: Next.js tự chèn thêm một role=alert (route announcer) ngoài trang
    await expect(page.locator("form").getByRole("alert")).toHaveText("Sai tên đăng nhập hoặc mật khẩu");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("đăng xuất → mở lại /checkout phải đăng nhập lại", async ({ page }) => {
    await login(page, "thungan1", /\/checkout$/);
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("UC11 chủ quán sửa giá (L1)", () => {
  test("admin đổi giá Cà phê đen → thu ngân thấy giá mới; hóa đơn cũ giữ giá cũ", async ({ browser }) => {
    const cashier = await (await browser.newContext()).newPage();
    await login(cashier, "thungan1", /\/checkout$/);
    await addToCart(cashier, "Cà phê đen", "M");
    await cashier.getByRole("button", { name: "THANH TOÁN" }).click();
    await expect(cashier).toHaveURL(/\/receipt\/CP-/);
    const oldReceipt = cashier.url();

    const admin = await (await browser.newContext()).newPage();
    await login(admin, "admin", /\/products$/);
    const row = admin.locator("tr", { hasText: "Cà phê đen" });
    const setPrice = async (price: string) => {
      await row.getByRole("button", { name: "Sửa" }).click();
      const dialog = admin.getByRole("dialog");
      await dialog.getByLabel("Giá bán size S / M (đ)").fill(price);
      await dialog.getByRole("button", { name: "Lưu" }).click();
      await expect(dialog).toBeHidden();
    };
    await setPrice("31000");
    try {
      await expect(row).toContainText("31.000 đ");
      await expect(row).toContainText("37.000 đ"); // size L tự cộng 6.000đ

      await cashier.goto("/checkout");
      await expect(cashier.getByRole("button", { name: /Cà phê đen/ })).toContainText("31.000 đ");
      await cashier.goto(oldReceipt);
      await expect(cashier.getByText("TỔNG CỘNG").locator("..")).toContainText("29.000 đ");
    } finally {
      await setPrice("29000");
    }
  });

  test("UC12: chủ quán mở màn Kiểm thử thấy 15 hạng mục; thu ngân bị chuyển trang và API trả 403", async ({ browser }) => {
    const admin = await (await browser.newContext()).newPage();
    await login(admin, "admin", /\/products$/);
    await admin.getByRole("link", { name: "Kiểm thử" }).click();
    await expect(admin).toHaveURL(/\/test-checklist$/);
    await expect(admin.getByRole("heading", { name: "Kiểm thử tự động" })).toBeVisible();
    await expect(admin.getByRole("heading", { name: "Tình trạng từng hạng mục" }).locator("xpath=following-sibling::ol[1]/li")).toHaveCount(15);
    await expect(admin.getByRole("navigation", { name: "Mục lục" }).getByRole("link", { name: "Cách chạy" })).toBeVisible();

    const cashier = await (await browser.newContext()).newPage();
    await login(cashier, "thungan1", /\/checkout$/);
    await expect(cashier.getByRole("link", { name: "Kiểm thử" })).toHaveCount(0);
    await cashier.goto("/test-checklist");
    await expect(cashier).toHaveURL(/\/checkout$/);
    expect((await cashier.request.get("/api/test-checklist")).status()).toBe(403);
  });

  test("thu ngân không vào được màn Sản phẩm, API sửa giá trả 403", async ({ page }) => {
    await login(page, "thungan1", /\/checkout$/);
    await page.goto("/products");
    await expect(page).toHaveURL(/\/checkout$/);
    const res = await page.request.patch("/api/products/1", { data: { price: 1 } });
    expect(res.status()).toBe(403);
  });
});
