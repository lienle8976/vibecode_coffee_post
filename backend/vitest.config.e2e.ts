// Test cần CSDL thật (database tên *_test): test/{api,auth,integration,database,security}/**/*.e2e-spec.ts
// `npm run test:e2e` (tất cả) · `npm run test:api` / `test:auth` / `test:integration` / `test:db` / `test:security` · `npm run test:e2e:cov`
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/test-database.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    fileParallelism: false, // các file dùng chung một database test
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      DATABASE_URL: testDatabaseUrl(),
      JWT_SECRET: process.env.JWT_SECRET ?? 'e2e-test-secret-khong-dung-cho-production-0123456789',
    },
    reporters: process.env.CI ? ['default', 'junit'] : ['default'],
    outputFile: { junit: './reports/junit-e2e.xml' },
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage/e2e',
      reporter: ['text-summary', 'html', 'lcov', 'json-summary'],
      include: ['src/**/*.ts'],
      // seed-data.ts chạy trong globalSetup (tiến trình khác, không đo được); database-url.ts có unit test riêng
      exclude: ['src/generated/**', 'src/**/*.spec.ts', 'src/main.ts', 'src/seed.ts', 'src/seed-data.ts', 'src/database-url.ts'],
      // branches thấp hơn vì TypeScript sinh nhánh `typeof X === "undefined"` cho mỗi decorator có kiểu
      thresholds: { lines: 90, functions: 90, branches: 75, statements: 90 },
    },
  },
});
