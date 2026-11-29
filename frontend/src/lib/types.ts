// Kiểu dữ liệu trả về từ backend (xem .claude/docs/api/README.md)
export type Role = "ADMIN" | "MANAGER" | "CASHIER" | "BARISTA";
export type Size = "S" | "M" | "L";
export type OrderSource = "COUNTER" | "GRABFOOD" | "SHOPEEFOOD";

export interface SessionUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  /** Giá size S / M (VND) */
  price: number;
  isActive: boolean;
}

export interface ProductsResponse {
  products: Product[];
  sizeSurcharge: Record<Size, number>;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  size: Size;
  qty: number;
  unitPrice: number;
  lineTotal: number;
}

export type ChecklistStatus = "ok" | "warn" | "skip" | "unknown";

/** GET /api/test-checklist (chỉ ADMIN) */
export interface TestChecklist {
  updatedAt: string;
  items: { no: number; name: string; status: ChecklistStatus }[];
  summary: { categories: number; ok: number; warn: number; skip: number; unknown: number; total: string | null };
  markdown: string;
}

export interface Order {
  id: number;
  code: string;
  source: OrderSource;
  externalCode: string | null;
  status: "PENDING" | "DONE";
  total: number;
  createdAt: string;
  completedAt: string | null;
  createdBy: { username: string; fullName: string };
  items: OrderItem[];
}
