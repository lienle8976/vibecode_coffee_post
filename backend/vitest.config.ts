// Unit test: src/**/*.spec.ts — không cần CSDL. `npm test` · `npm run test:cov`
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    // config.ts bắt buộc JWT_SECRET + chuỗi kết nối khi import. Unit test KHÔNG kết nối CSDL:
    // cổng 1 cố ý không có máy chủ, lỡ có code nào kết nối thì test đỏ ngay.
    env: {
      JWT_SECRET: 'unit-test-secret-khong-dung-cho-production-0123456789',
      DATABASE_URL: 'postgresql://unit:unit@127.0.0.1:1/khong_ket_noi_test',
    },
    reporters: process.env.CI ? ['default', 'junit'] : ['default'],
    outputFile: { junit: './reports/junit-unit.xml' },
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage/unit',
      reporter: ['text-summary', 'html', 'lcov', 'json-summary'],
      // Unit test đo phần logic thuần; controller / service có Prisma đo ở coverage e2e
      include: [
        'src/orders/pricing.ts',
        'src/**/*.schema.ts',
        'src/auth/auth.guard.ts',
        'src/auth/auth.service.ts',
        'src/common/*.ts',
        'src/database-url.ts',
        'src/test-checklist/checklist-parser.ts',
        'src/test-checklist/test-checklist.service.ts',
      ],
      exclude: ['src/common/swagger-responses.ts'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
