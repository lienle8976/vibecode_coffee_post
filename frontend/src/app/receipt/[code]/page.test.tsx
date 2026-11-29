// Component test màn Hóa đơn (UC08): mọi con số lấy từ server, không tính lại.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, order, user } from "@/test/mock-api";
import { routerState } from "@/test/router";
import ReceiptPage from "./page";

describe("Màn Hóa đơn", () => {
  it("hiện mã, dòng món, đơn giá đã chụp và tổng do server trả", async () => {
    routerState.params = { code: "CP-000123" };
    // total cố ý khác Σ lineTotal: giao diện phải hiện đúng số server trả, không tự cộng
    mockApi({ "GET /api/auth/me": { body: user("CASHIER") }, "GET /api/orders/CP-000123": { body: order({ total: 99000, externalCode: "GF-1", source: "GRABFOOD" }) } });
    render(<ReceiptPage />);
    expect(await screen.findByText("Mã: CP-000123")).toBeInTheDocument();
    expect(screen.getByText("Bạc xỉu (L)")).toBeInTheDocument();
    expect(screen.getByText("41.000")).toBeInTheDocument();
    expect(screen.getByText("99.000 đ")).toBeInTheDocument();
    expect(screen.getByText(/GrabFood \(GF-1\)/)).toBeInTheDocument();
  });

  it("nút In gọi window.print()", async () => {
    routerState.params = { code: "CP-000123" };
    const print = vi.fn();
    vi.stubGlobal("print", print);
    mockApi({ "GET /api/auth/me": { body: user("CASHIER") }, "GET /api/orders/CP-000123": { body: order() } });
    render(<ReceiptPage />);
    await userEvent.click(await screen.findByRole("button", { name: /In hóa đơn/ }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it("không có hóa đơn → hiện lỗi 404 của server", async () => {
    routerState.params = { code: "CP-999999" };
    mockApi({ "GET /api/auth/me": { body: user("CASHIER") }, "GET /api/orders/CP-999999": { status: 404, body: { error: "Không tìm thấy hóa đơn CP-999999" } } });
    render(<ReceiptPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Không tìm thấy hóa đơn CP-999999");
  });
});
