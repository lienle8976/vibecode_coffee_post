// Component test màn Quầy pha (UC10).
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, order, user } from "@/test/mock-api";
import BarPage from "./page";

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

describe("Màn Quầy pha", () => {
  it("hiện đơn chờ; đơn chờ ≥ 10 phút có viền đỏ; nhãn nguồn đơn", async () => {
    mockApi({
      "GET /api/auth/me": { body: user("BARISTA") },
      "GET /api/orders?status=pending": {
        body: [order({ id: 1, code: "CP-000001", createdAt: minutesAgo(15), source: "GRABFOOD" }), order({ id: 2, code: "CP-000002", createdAt: minutesAgo(2) })],
      },
    });
    render(<BarPage />);
    expect(await screen.findByText("Đơn chờ pha (2)")).toBeInTheDocument();
    const late = screen.getByText("CP-000001").closest("article") as HTMLElement;
    const fresh = screen.getByText("CP-000002").closest("article") as HTMLElement;
    expect(late).toHaveClass("border-red-600");
    expect(within(late).getByText(/chờ 15 phút/)).toBeInTheDocument();
    expect(within(late).getByText("GrabFood")).toBeInTheDocument();
    expect(fresh).not.toHaveClass("border-red-600");
    expect(within(fresh).getByText(/2 ×/)).toBeInTheDocument();
  });

  it("bấm Đã pha xong → PATCH đúng mã rồi tải lại hàng đợi", async () => {
    let pending = [order({ code: "CP-000009" })];
    const { calls } = mockApi({
      "GET /api/auth/me": { body: user("BARISTA") },
      "GET /api/orders?status=pending": () => ({ body: pending }),
      "PATCH /api/orders/CP-000009/done": () => {
        pending = [];
        return { body: order({ code: "CP-000009", status: "DONE" }) };
      },
    });
    render(<BarPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Đã pha xong" }));
    expect(await screen.findByText("Chưa có đơn nào chờ pha.")).toBeInTheDocument();
    expect(calls("PATCH /api/orders/CP-000009/done")).toHaveLength(1);
  });

  it("đơn đã được người khác xử lý (404) → hiện lỗi", async () => {
    mockApi({
      "GET /api/auth/me": { body: user("BARISTA") },
      "GET /api/orders?status=pending": { body: [order({ code: "CP-000009" })] },
      "PATCH /api/orders/CP-000009/done": { status: 404, body: { error: "Không có đơn CP-000009 đang chờ pha" } },
    });
    render(<BarPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Đã pha xong" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Không có đơn CP-000009 đang chờ pha"));
  });
});
