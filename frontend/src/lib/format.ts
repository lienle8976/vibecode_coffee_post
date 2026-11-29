import type { OrderSource, Role } from "./types";

/** 35000 → "35.000 đ" */
export const money = (n: number) => `${n.toLocaleString("vi-VN")} đ`;

const TZ = "Asia/Ho_Chi_Minh";
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Chủ quán",
  MANAGER: "Quản lý",
  CASHIER: "Thu ngân",
  BARISTA: "Pha chế",
};

export const SOURCE_LABEL: Record<OrderSource, string> = {
  COUNTER: "Tại quầy",
  GRABFOOD: "GrabFood",
  SHOPEEFOOD: "ShopeeFood",
};

export const SOURCE_COLOR: Record<OrderSource, string> = {
  COUNTER: "bg-coffee-600",
  GRABFOOD: "bg-grab",
  SHOPEEFOOD: "bg-shopee",
};

/** Menu trên thanh trên cùng theo vai trò (khớp bảng quyền của backend). */
export const NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/checkout", label: "Bán hàng", roles: ["CASHIER", "MANAGER", "ADMIN"] },
  { href: "/bar", label: "Quầy pha", roles: ["BARISTA", "MANAGER", "ADMIN"] },
  { href: "/products", label: "Sản phẩm", roles: ["ADMIN"] },
  { href: "/test-checklist", label: "Kiểm thử", roles: ["ADMIN"] },
];

/** "Cách chạy" → "cach-chay": id tiêu đề / mục lục (bỏ dấu tiếng Việt). */
export function slug(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Trang mở ra sau khi đăng nhập. */
export function homeFor(role: Role): string {
  if (role === "BARISTA") return "/bar";
  if (role === "ADMIN") return "/products";
  return "/checkout";
}
