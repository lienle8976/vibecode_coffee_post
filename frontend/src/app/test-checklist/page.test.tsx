// Component test màn Kiểm thử (UC12): tóm tắt, 15 hạng mục, Markdown (bảng GFM), an toàn XSS, chỉ chủ quán.
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, user } from "@/test/mock-api";
import { router } from "@/test/router";
import type { TestChecklist } from "@/lib/types";
import TestChecklistPage from "./page";

const MARKDOWN = [
  "# TEST CHECKLIST — CoffeePOS",
  "## Cách chạy",
  "| Mục đích | Lệnh |",
  "|---|---|",
  "| Tất cả | `node scripts/run-all-tests.mjs` |",
  "## Rủi ro còn lại",
  'Chữ có thẻ <img src=x onerror="alert(1)"> và [link nội bộ](.claude/docs/api/README.md).',
].join("\n");

const DATA: TestChecklist = {
  updatedAt: "2026-11-29T06:30:00.000Z",
  items: [
    { no: 1, name: "Static Code Analysis", status: "ok" },
    { no: 15, name: "CI/CD Automated Testing", status: "warn" },
  ],
  summary: { categories: 15, ok: 14, warn: 1, skip: 0, unknown: 0, total: "296 test / bước tự động" },
  markdown: MARKDOWN,
};

function setup(reply: Parameters<typeof mockApi>[0][string] = { body: DATA }) {
  const api = mockApi({ "GET /api/auth/me": { body: user("ADMIN") }, "GET /api/test-checklist": reply });
  const view = render(<TestChecklistPage />);
  return { ...api, ...view };
}

describe("Màn Kiểm thử", () => {
  it("thẻ tóm tắt + dòng tổng + giờ cập nhật (giờ Việt Nam)", async () => {
    setup();
    const summary = await screen.findByRole("region", { name: "Tóm tắt" });
    expect(within(summary).getByText("Hạng mục").nextElementSibling).toHaveTextContent("15");
    expect(within(summary).getByText("✅ Đạt").nextElementSibling).toHaveTextContent("14");
    expect(within(summary).getByText("⚠️ Còn hạn chế").nextElementSibling).toHaveTextContent("1");
    expect(screen.getByRole("status")).toHaveTextContent("Tổng: 296 test / bước tự động");
    const updated = screen.getByText(/TEST_CHECKLIST\.md · cập nhật/);
    expect(updated).toHaveTextContent("29/11/2026");
    expect(updated).toHaveTextContent("13:30"); // 06:30 UTC → 13:30 giờ Việt Nam
  });

  it("danh sách hạng mục hiện trạng thái bằng CHỮ (không chỉ màu)", async () => {
    setup();
    const list = (await screen.findByRole("heading", { name: "Tình trạng từng hạng mục" })).nextElementSibling as HTMLElement;
    expect(within(list).getByText("CI/CD Automated Testing").parentElement).toHaveTextContent("⚠️ Còn hạn chế");
    expect(within(list).getByText("Static Code Analysis").parentElement).toHaveTextContent("✅ Đạt");
  });

  it("render Markdown: bảng GFM, mục lục trỏ tới tiêu đề có id", async () => {
    setup();
    expect(await screen.findByRole("cell", { name: "node scripts/run-all-tests.mjs" })).toBeInTheDocument();
    const toc = screen.getByRole("navigation", { name: "Mục lục" });
    expect(within(toc).getByRole("link", { name: "Cách chạy" })).toHaveAttribute("href", "#cach-chay");
    expect(screen.getByRole("heading", { level: 2, name: "Cách chạy" })).toHaveAttribute("id", "cach-chay");
  });

  it("HTML trong Markdown KHÔNG được chèn vào trang; link tới file nội bộ hiện như chữ", async () => {
    const { container } = setup();
    await screen.findByText(/Chữ có thẻ/);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByRole("link", { name: "link nội bộ" })).toBeNull();
    expect(screen.getByText("link nội bộ")).toBeInTheDocument();
  });

  it("Tải lại → gọi API lần nữa", async () => {
    const { calls } = setup();
    await userEvent.click(await screen.findByRole("button", { name: "⟳ Tải lại" }));
    await waitFor(() => expect(calls("GET /api/test-checklist")).toHaveLength(2));
  });

  it("server chưa có file (404) → hiện lỗi", async () => {
    setup({ status: 404, body: { error: "Chưa có TEST_CHECKLIST.md trên máy chủ" } });
    expect(await screen.findByRole("alert")).toHaveTextContent("Chưa có TEST_CHECKLIST.md trên máy chủ");
  });

  it("không phải chủ quán → chuyển về màn của mình, không gọi API checklist", async () => {
    const { calls } = mockApi({ "GET /api/auth/me": { body: user("MANAGER") } });
    render(<TestChecklistPage />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/checkout"));
    expect(calls("GET /api/test-checklist")).toHaveLength(0);
  });
});
