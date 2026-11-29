// Component test màn Bán hàng (UC02, UC03, UC07, UC09): giỏ hàng, size L, KHÔNG gửi giá, chống bấm hai lần.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, order, PRODUCTS, PRODUCTS_RESPONSE, user } from "@/test/mock-api";
import { router } from "@/test/router";
import CheckoutPage from "./page";

function setup(extra: Parameters<typeof mockApi>[0] = {}) {
  const api = mockApi({ "GET /api/auth/me": { body: user("CASHIER", "thungan1") }, "GET /api/products": { body: PRODUCTS_RESPONSE }, ...extra });
  render(<CheckoutPage />);
  return api;
}

/** Chạm món → chọn size → bấm + (qty - 1) lần → Thêm vào đơn. */
async function addItem(name: string, size: "S" | "M" | "L", qty: number) {
  await userEvent.click(await screen.findByRole("button", { name: new RegExp(name) }));
  const dialog = screen.getByRole("dialog", { name });
  await userEvent.click(within(dialog).getByRole("button", { name: new RegExp(`^${size}`) }));
  for (let i = 1; i < qty; i++) await userEvent.click(within(dialog).getByRole("button", { name: "Thêm 1 ly" }));
  return dialog;
}

const total = () => screen.getByText("Tạm tính").nextElementSibling;

describe("Màn Bán hàng", () => {
  it("hiện lưới món, lọc theo danh mục và tìm kiếm", async () => {
    setup();
    expect(await screen.findByRole("button", { name: /Bạc xỉu/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Trà" }));
    expect(screen.queryByRole("button", { name: /Bạc xỉu/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Tất cả" }));
    await userEvent.type(screen.getByLabelText("Tìm món"), "không có");
    expect(screen.getByText("Không có món phù hợp.")).toBeInTheDocument();
  });

  it("size L cộng 6.000đ: Bạc xỉu L × 2 = 82.000 đ trong hộp thoại và trong giỏ", async () => {
    setup();
    const dialog = await addItem("Bạc xỉu", "L", 2);
    expect(within(dialog).getByText("82.000 đ")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Thêm vào đơn" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Bạc xỉu · L")).toBeInTheDocument();
    expect(total()).toHaveTextContent("82.000 đ");
  });

  it("thêm cùng món cùng size lần nữa → cộng dồn số lượng, không tạo dòng mới", async () => {
    setup();
    await userEvent.click((await addItem("Cà phê đen", "M", 1)).querySelector("button.bg-blue-600") as HTMLElement);
    await userEvent.click((await addItem("Cà phê đen", "M", 2)).querySelector("button.bg-blue-600") as HTMLElement);
    expect(screen.getAllByText("Cà phê đen · M")).toHaveLength(1);
    expect(screen.getByLabelText("Số lượng Cà phê đen")).toHaveValue(3);
    expect(total()).toHaveTextContent("87.000 đ");
  });

  it("số lượng ngoài 1–50 → ô viền đỏ, thành tiền dòng hiện '—'", async () => {
    setup();
    await userEvent.click((await addItem("Bạc xỉu", "M", 1)).querySelector("button.bg-blue-600") as HTMLElement);
    const qty = screen.getByLabelText("Số lượng Bạc xỉu");
    await userEvent.clear(qty);
    await userEvent.type(qty, "51");
    expect(qty).toHaveClass("border-red-600");
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("THANH TOÁN chỉ gửi { productId, size, qty } — KHÔNG gửi giá / tổng (L1) — rồi sang hóa đơn", async () => {
    const { calls } = setup({ "POST /api/orders": { status: 201, body: order() } });
    await userEvent.click((await addItem("Bạc xỉu", "L", 2)).querySelector("button.bg-blue-600") as HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "THANH TOÁN" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/receipt/CP-000123"));
    expect(calls("POST /api/orders")).toEqual([{ items: [{ productId: 3, size: "L", qty: 2 }], source: "COUNTER" }]);
    expect(JSON.stringify(calls("POST /api/orders"))).not.toMatch(/price|total/i);
  });

  it("bấm THANH TOÁN liên tiếp → chỉ 1 request (nút khóa khi đang gửi)", async () => {
    let release: () => void = () => undefined;
    const { calls } = setup({
      "POST /api/orders": () => new Promise((resolve) => (release = () => resolve({ status: 201, body: order() }))),
    });
    await userEvent.click((await addItem("Bạc xỉu", "M", 1)).querySelector("button.bg-blue-600") as HTMLElement);
    const pay = screen.getByRole("button", { name: "THANH TOÁN" });
    await userEvent.click(pay);
    await userEvent.click(pay);
    await userEvent.click(pay);
    expect(screen.getByRole("button", { name: /Đang thanh toán/ })).toBeDisabled();
    release();
    await waitFor(() => expect(router.push).toHaveBeenCalledTimes(1));
    expect(calls("POST /api/orders")).toHaveLength(1);
  });

  it("server từ chối → hiện câu lỗi, giữ giỏ, mở khóa nút để thử lại", async () => {
    setup({ "POST /api/orders": { status: 400, body: { error: "Món #3 không tồn tại hoặc đã ngừng bán" } } });
    await userEvent.click((await addItem("Bạc xỉu", "M", 1)).querySelector("button.bg-blue-600") as HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "THANH TOÁN" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tạo được đơn: Món #3 không tồn tại hoặc đã ngừng bán");
    expect(screen.getByRole("button", { name: "THANH TOÁN" })).toBeEnabled();
    expect(screen.getByText("Bạc xỉu · M")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("đơn GrabFood gửi kèm mã đơn trên app (đã trim)", async () => {
    const { calls } = setup({ "POST /api/orders": { status: 201, body: order({ source: "GRABFOOD" }) } });
    await userEvent.click((await addItem("Bạc xỉu", "M", 1)).querySelector("button.bg-blue-600") as HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "GrabFood" }));
    await userEvent.type(screen.getByLabelText("Mã đơn trên app (tùy chọn)"), "  GF-1  ");
    await userEvent.click(screen.getByRole("button", { name: "THANH TOÁN" }));
    await waitFor(() => expect(calls("POST /api/orders")).toEqual([{ items: [{ productId: 3, size: "M", qty: 1 }], source: "GRABFOOD", externalCode: "GF-1" }]));
  });

  it("nút THANH TOÁN bị khóa khi giỏ trống; Hủy đơn xóa giỏ", async () => {
    setup();
    await screen.findByRole("button", { name: /Bạc xỉu/ });
    expect(screen.getByRole("button", { name: "THANH TOÁN" })).toBeDisabled();
    await userEvent.click((await addItem("Bạc xỉu", "M", 1)).querySelector("button.bg-blue-600") as HTMLElement);
    await userEvent.click(screen.getByRole("button", { name: "Hủy đơn" }));
    expect(screen.getByText(/Chưa có món nào/)).toBeInTheDocument();
  });

  it("XSS: tên món chứa HTML được hiện như chữ, không chèn thẻ vào trang", async () => {
    const evil = '<img src=x onerror="alert(1)">';
    mockApi({
      "GET /api/auth/me": { body: user("CASHIER") },
      "GET /api/products": { body: { ...PRODUCTS_RESPONSE, products: [{ ...PRODUCTS[0], name: evil }] } },
    });
    const { container } = render(<CheckoutPage />);
    expect(await screen.findByText(evil)).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });

  it("không tải được danh sách món → hiện lỗi", async () => {
    mockApi({ "GET /api/auth/me": { body: user("CASHIER") }, "GET /api/products": { status: 500, body: { error: "Có lỗi xảy ra, vui lòng thử lại" } } });
    render(<CheckoutPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Có lỗi xảy ra, vui lòng thử lại");
  });
});
