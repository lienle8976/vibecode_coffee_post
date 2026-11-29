// Component test: Alert, Modal, Loading.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Alert, Loading, Modal } from "./ui";

describe("Alert", () => {
  it("lỗi dùng role=alert (trình đọc màn hình đọc ngay); cảnh báo / thông tin dùng role=status", () => {
    render(
      <>
        <Alert>Lỗi</Alert>
        <Alert kind="info">Tin</Alert>
      </>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Lỗi");
    expect(screen.getByRole("status")).toHaveTextContent("Tin");
  });
});

describe("Modal", () => {
  it("là dialog có tên, đóng bằng nút × hoặc bấm nền tối, bấm bên trong không đóng", async () => {
    const onClose = vi.fn();
    render(
      <Modal title="Bạc xỉu" onClose={onClose}>
        <p>Nội dung</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Bạc xỉu" });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    await userEvent.click(screen.getByText("Nội dung"));
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
    await userEvent.click(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("Loading", () => {
  it("hiện chữ mặc định hoặc tùy chọn", () => {
    render(<Loading />);
    expect(screen.getByText("Đang tải…")).toBeInTheDocument();
  });
});
