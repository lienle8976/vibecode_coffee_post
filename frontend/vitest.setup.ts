// Chạy trước mọi file test: matcher của jest-dom, giả lập router của Next.js và next/link.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { routerState } from "./src/test/router";

vi.mock("next/navigation", async () => {
  const { router, routerState: state } = await import("./src/test/router");
  return {
    useRouter: () => router,
    usePathname: () => state.pathname,
    useParams: () => state.params,
  };
});

vi.mock("next/link", async () => {
  const { createElement } = await import("react");
  return {
    default: ({ href, ...rest }: { href: string } & Record<string, unknown>) => createElement("a", { href, ...rest }),
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  routerState.pathname = "/";
  routerState.params = {};
});
