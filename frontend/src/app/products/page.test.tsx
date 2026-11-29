// Component test màn Sản phẩm (UC11): bảng giá, giá size L tự tính, thêm món, ngừng bán.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, PRODUCTS, PRODUCTS_RESPONSE, user } from "@/test/mock-api";
import ProductsPage from "./page";

const base = { "GET /api/auth/me": { body: user("ADMIN") }, "GET /api/products?includeInactive=true": { body: PRODUCTS_RESPONSE } };

describe("Màn Sản phẩm", () => {
  it("bảng hiện giá S/M và giá L = giá + 6.000đ", async () => {
    mockApi(base);
    render(<ProductsPage />);
    const row = (await screen.findByText("Bạc xỉu")).closest("tr") as HTMLElement;
    expect(within(row).getByText("35.000 đ")).toBeInTheDocument();
    expect(within(row).getByText("41.000 đ")).toBeInTheDocument();
  });

  it("thêm món: gửi số nguyên, hiện trước giá L, đóng form và tải lại", async () => {
    const { calls } = mockApi({ ...base, "POST /api/products": { status: 201, body: { ...PRODUCTS[0], id: 9 } } });
    render(<ProductsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "+ Thêm món" }));
    const dialog = screen.getByRole("dialog", { name: "Thêm món" });
    await userEvent.type(within(dialog).getByLabelText("Tên món"), "Trà sen");
    await userEvent.clear(within(dialog).getByLabelText("Danh mục"));
    await userEvent.type(within(dialog).getByLabelText("Danh mục"), "Trà");
    await userEvent.type(within(dialog).getByLabelText("Giá bán size S / M (đ)"), "40000");
    expect(within(dialog).getByText(/Size L tự động = 46.000 đ/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(calls("POST /api/products")).toEqual([{ name: "Trà sen", category: "Trà", price: 40000, isActive: true }]);
  });

  it("lỗi trùng tên (409) hiện trong form", async () => {
    mockApi({ ...base, "POST /api/products": { status: 409, body: { error: "Dữ liệu bị trùng (tên đã tồn tại)" } } });
    render(<ProductsPage />);
    await userEvent.click(await screen.findByRole("button", { name: "+ Thêm món" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.type(within(dialog).getByLabelText("Tên món"), "Bạc xỉu");
    await userEvent.type(within(dialog).getByLabelText("Giá bán size S / M (đ)"), "1000");
    await userEvent.click(within(dialog).getByRole("button", { name: "Lưu" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Dữ liệu bị trùng (tên đã tồn tại)");
  });

  it("Ngừng bán → PATCH { isActive: false }", async () => {
    const { calls } = mockApi({ ...base, "PATCH /api/products/3": { body: { ...PRODUCTS[1], isActive: false } } });
    render(<ProductsPage />);
    const row = (await screen.findByText("Bạc xỉu")).closest("tr") as HTMLElement;
    await userEvent.click(within(row).getByRole("button", { name: "Ngừng bán" }));
    await waitFor(() => expect(calls("PATCH /api/products/3")).toEqual([{ isActive: false }]));
  });
});
