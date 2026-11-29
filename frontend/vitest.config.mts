// Unit + component test cho frontend: src/**/*.test.{ts,tsx}, chạy trong jsdom (không cần backend).
// `npm test` · `npm run test:cov` → coverage/
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true }, // alias "@/..." trong tsconfig.json
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    reporters: process.env.CI ? ["default", "junit"] : ["default"],
    outputFile: { junit: "./reports/junit-frontend.xml" },
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["text-summary", "html", "lcov", "json-summary"],
      include: ["src/lib/**", "src/components/**", "src/app/**/page.tsx"],
      exclude: ["src/lib/types.ts", "src/test/**"],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
});
