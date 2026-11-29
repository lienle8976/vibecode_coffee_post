// Component test màn Đăng nhập (UC01).
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, user } from "@/test/mock-api";
import { router } from "@/test/router";
import LoginPage from "./page";

async function fill(username: string, password: string) {
  await userEvent.type(screen.getByLabelText("Tên đăng nhập"), username);
  await userEvent.type(screen.getByLabelText("Mật khẩu"), password);
  await userEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
}

describe("Màn Đăng nhập", () => {
  it.each([
    ["CASHIER", "/checkout"],
    ["BARISTA", "/bar"],
    ["ADMIN", "/products"],
  ] as const)("đăng nhập %s → chuyển tới %s", async (role, home) => {
    const { calls } = mockApi({ "POST /api/auth/login": { body: user(role) } });
    render(<LoginPage />);
    await fill("ten", "123456");
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(home));
    expect(calls("POST /api/auth/login")).toEqual([{ username: "ten", password: "123456" }]);
  });

  it("sai mật khẩu → hiện câu lỗi của server, mở lại nút", async () => {
    mockApi({ "POST /api/auth/login": { status: 401, body: { error: "Sai tên đăng nhập hoặc mật khẩu" } } });
    render(<LoginPage />);
    await fill("thungan1", "sai");
    expect(await screen.findByRole("alert")).toHaveTextContent("Sai tên đăng nhập hoặc mật khẩu");
    expect(screen.getByRole("button", { name: "Đăng nhập" })).toBeEnabled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("ô mật khẩu là type=password, hai ô bắt buộc nhập", () => {
    render(<LoginPage />);
    expect(screen.getByLabelText("Mật khẩu")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Tên đăng nhập")).toBeRequired();
    expect(screen.getByLabelText("Mật khẩu")).toBeRequired();
  });
});
