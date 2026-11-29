// Unit test hàm định dạng + bảng menu theo vai trò.
import { clock, dateTime, homeFor, money, NAV, slug } from "./format";

describe("slug", () => {
  it.each([
    ["15 hạng mục", "15-hang-muc"],
    ["Rủi ro còn lại / đề xuất (chưa làm, cần chủ quán quyết)", "rui-ro-con-lai-de-xuat-chua-lam-can-chu-quan-quyet"],
    ["Đường dẫn", "duong-dan"],
  ])("%s → %s", (text, id) => {
    expect(slug(text)).toBe(id);
  });
});

describe("money", () => {
  it.each([
    [35000, "35.000 đ"],
    [0, "0 đ"],
    [1_250_000, "1.250.000 đ"],
  ])("%s → %s", (n, text) => {
    expect(money(n)).toBe(text);
  });
});

describe("giờ Việt Nam (Asia/Ho_Chi_Minh) bất kể múi giờ máy", () => {
  it("00:45 UTC → 07:45", () => {
    expect(clock("2026-11-28T00:45:12.000Z")).toBe("07:45");
    expect(dateTime("2026-11-28T00:45:12.000Z")).toMatch(/28\/11\/2026/);
  });
});

describe("homeFor / NAV (khớp ma trận quyền của backend)", () => {
  it("trang mở ra sau đăng nhập theo vai trò", () => {
    expect([homeFor("CASHIER"), homeFor("MANAGER"), homeFor("BARISTA"), homeFor("ADMIN")]).toEqual(["/checkout", "/checkout", "/bar", "/products"]);
  });

  it("menu: Bán hàng = CASHIER/MANAGER/ADMIN, Quầy pha = BARISTA/MANAGER/ADMIN, Sản phẩm + Kiểm thử = ADMIN", () => {
    expect(Object.fromEntries(NAV.map((n) => [n.href, [...n.roles].sort()]))).toEqual({
      "/checkout": ["ADMIN", "CASHIER", "MANAGER"],
      "/bar": ["ADMIN", "BARISTA", "MANAGER"],
      "/products": ["ADMIN"],
      "/test-checklist": ["ADMIN"],
    });
  });

  it("trang mặc định của mỗi vai trò nằm trong menu vai trò đó được thấy", () => {
    for (const role of ["ADMIN", "MANAGER", "CASHIER", "BARISTA"] as const) {
      expect(NAV.find((n) => n.href === homeFor(role))?.roles).toContain(role);
    }
  });
});
