// Router giả của Next.js cho test (gắn bằng vi.mock trong vitest.setup.ts).
export const router = { push: vi.fn(), replace: vi.fn(), back: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };
export const routerState: { pathname: string; params: Record<string, string> } = { pathname: "/", params: {} };
