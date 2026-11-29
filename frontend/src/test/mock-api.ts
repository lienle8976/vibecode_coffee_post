// Giả lập backend cho component test: thay fetch toàn cục bằng bảng "METHOD /api/path" → response.
import type { Order, Product, SessionUser } from "@/lib/types";

type Reply = { status?: number; body?: unknown } | ((init: RequestInit) => { status?: number; body?: unknown } | Promise<{ status?: number; body?: unknown }>);

export function mockApi(routes: Record<string, Reply>) {
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const key = `${init.method ?? "GET"} ${url}`;
    const route = routes[key];
    if (!route) throw new Error(`Chưa giả lập ${key}`);
    const { status = 200, body } = typeof route === "function" ? await route(init) : route;
    return new Response(status === 204 ? null : JSON.stringify(body ?? null), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  /** Các lần gọi tới một route, kèm body đã parse. */
  const calls = (key: string) =>
    fetchMock.mock.calls
      .filter(([url, init]) => `${init?.method ?? "GET"} ${url}` === key)
      .map(([, init]) => (init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined));
  return { fetchMock, calls };
}

export const user = (role: SessionUser["role"], username = "u"): { user: SessionUser } => ({
  user: { id: 1, username, fullName: `Người ${role}`, role },
});

export const PRODUCTS: Product[] = [
  { id: 1, name: "Cà phê đen", category: "Cà phê", price: 29000, isActive: true },
  { id: 3, name: "Bạc xỉu", category: "Cà phê", price: 35000, isActive: true },
  { id: 5, name: "Trà đào cam sả", category: "Trà", price: 45000, isActive: true },
];
export const PRODUCTS_RESPONSE = { products: PRODUCTS, sizeSurcharge: { S: 0, M: 0, L: 6000 } };

export function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 123,
    code: "CP-000123",
    source: "COUNTER",
    externalCode: null,
    status: "PENDING",
    total: 82000,
    createdAt: new Date().toISOString(),
    completedAt: null,
    createdBy: { username: "thungan1", fullName: "Thu ngân 1" },
    items: [{ id: 1, productId: 3, productName: "Bạc xỉu", size: "L", qty: 2, unitPrice: 41000, lineTotal: 82000 }],
    ...overrides,
  };
}
