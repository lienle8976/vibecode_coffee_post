// Unit test api(): gọi cùng nguồn /api, đổi lỗi server thành ApiError tiếng Việt, 401 → về /login.
import { mockApi } from "@/test/mock-api";
import { api, ApiError, errorMessage } from "./api";

describe("api()", () => {
  let location: { href: string };
  beforeEach(() => {
    location = { href: "http://localhost/checkout" };
    vi.stubGlobal("location", location);
  });

  it("gửi JSON tới /api/..., kèm cookie cùng nguồn, không cache", async () => {
    const { fetchMock } = mockApi({ "POST /api/orders": { status: 201, body: { code: "CP-000001" } } });
    await expect(api("/orders", { method: "POST", json: { items: [] } })).resolves.toEqual({ code: "CP-000001" });
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init).toMatchObject({ credentials: "same-origin", cache: "no-store", body: '{"items":[]}' });
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("204 → undefined", async () => {
    mockApi({ "POST /api/auth/logout": { status: 204 } });
    await expect(api("/auth/logout", { method: "POST" })).resolves.toBeUndefined();
  });

  it("lỗi có { error } → ApiError mang đúng câu của server và mã HTTP", async () => {
    mockApi({ "POST /api/orders": { status: 400, body: { error: "Đơn phải có ít nhất một món" } } });
    const err = await api("/orders", { method: "POST", json: {} }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, message: "Đơn phải có ít nhất một món" });
  });

  it("lỗi không có { error } (vd 502 từ proxy) → câu chung", async () => {
    mockApi({ "GET /api/products": { status: 502, body: "<html>Bad gateway</html>" } });
    await expect(api("/products")).rejects.toThrow("Có lỗi xảy ra, vui lòng thử lại");
  });

  it("mất mạng → ApiError status 0 'Không kết nối được máy chủ'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(api("/products")).rejects.toMatchObject({ status: 0, message: "Không kết nối được máy chủ, vui lòng thử lại" });
  });

  it("401 ở màn khác → chuyển về /login", async () => {
    mockApi({ "GET /api/products": { status: 401, body: { error: "Phiên đăng nhập đã hết, vui lòng đăng nhập lại" } } });
    await expect(api("/products")).rejects.toMatchObject({ status: 401 });
    expect(location.href).toBe("/login");
  });

  it("401 khi đăng nhập sai → KHÔNG chuyển trang (để hiện lỗi trên form)", async () => {
    mockApi({ "POST /api/auth/login": { status: 401, body: { error: "Sai tên đăng nhập hoặc mật khẩu" } } });
    await expect(api("/auth/login", { method: "POST", json: {} })).rejects.toThrow("Sai tên đăng nhập hoặc mật khẩu");
    expect(location.href).toBe("http://localhost/checkout");
  });
});

describe("errorMessage", () => {
  it("lấy message của Error, giá trị khác → câu chung", () => {
    expect(errorMessage(new Error("x"))).toBe("x");
    expect(errorMessage("chuỗi")).toBe("Có lỗi xảy ra, vui lòng thử lại");
  });
});
