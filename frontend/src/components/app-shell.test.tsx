// Component test AppShell: kiểm tra phiên, menu theo vai trò, sai vai trò thì chuyển trang, đăng xuất.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, user } from "@/test/mock-api";
import { router, routerState } from "@/test/router";
import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("đúng vai trò → hiện nội dung, tên người dùng và menu đúng quyền", async () => {
    mockApi({ "GET /api/auth/me": { body: user("MANAGER") } });
    routerState.pathname = "/checkout";
    render(<AppShell roles={["CASHIER", "MANAGER", "ADMIN"]}>{(u) => <p>Xin chào {u.role}</p>}</AppShell>);
    expect(await screen.findByText("Xin chào MANAGER")).toBeInTheDocument();
    expect(screen.getByText(/Người MANAGER \(Quản lý\)/)).toBeInTheDocument();
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["Bán hàng", "Quầy pha"]);
    expect(screen.getByRole("link", { name: "Bán hàng" })).toHaveClass("bg-coffee-600"); // đang ở trang này
  });

  it("sai vai trò (pha chế mở màn Bán hàng) → chuyển về /bar, không hiện nội dung", async () => {
    mockApi({ "GET /api/auth/me": { body: user("BARISTA") } });
    render(<AppShell roles={["CASHIER", "MANAGER", "ADMIN"]}>{() => <p>Nội dung bán hàng</p>}</AppShell>);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/bar"));
    expect(screen.queryByText("Nội dung bán hàng")).not.toBeInTheDocument();
  });

  it("chưa đăng nhập (401) → chỉ hiện đang tải (api() tự chuyển /login)", async () => {
    vi.stubGlobal("location", { href: "" });
    mockApi({ "GET /api/auth/me": { status: 401, body: { error: "Vui lòng đăng nhập" } } });
    render(<AppShell roles={["ADMIN"]}>{() => <p>Bí mật</p>}</AppShell>);
    await waitFor(() => expect(window.location.href).toBe("/login"));
    expect(screen.queryByText("Bí mật")).not.toBeInTheDocument();
  });

  it("Đăng xuất → gọi API rồi về /login", async () => {
    const { calls } = mockApi({ "GET /api/auth/me": { body: user("ADMIN") }, "POST /api/auth/logout": { status: 204 } });
    render(<AppShell roles={["ADMIN"]}>{() => <p>Trang</p>}</AppShell>);
    await userEvent.click(await screen.findByRole("button", { name: "Đăng xuất" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
    expect(calls("POST /api/auth/logout")).toHaveLength(1);
  });
});
