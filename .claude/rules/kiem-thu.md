---
paths:
  - "backend/src/**/*.spec.ts"
  - "backend/test/**"
  - "backend/vitest.config*.ts"
  - "frontend/src/**/*.test.ts"
  - "frontend/src/**/*.test.tsx"
  - "frontend/src/test/**"
  - "frontend/vitest.*"
  - "e2e/**"
  - "scripts/**"
  - ".github/workflows/**"
  - "TEST_CHECKLIST.md"
---

# Rule: Kiểm thử

Mẫu code: skill `viet-test` và skill chính thức `nestjs-testing` (`backend/.claude/skills/`). Danh sách 15 hạng mục, vị trí và trạng thái: `TEST_CHECKLIST.md` (gốc) — thêm / bỏ / đổi test thì **cập nhật file này** (số test, trạng thái, rủi ro).

## Công cụ

- **Vitest** (dự án ESM): `vi.fn()`, không `jest.fn()`. Backend: unit cạnh code `src/**/*.spec.ts` → `npm test`; test cần CSDL trong `test/<api|auth|integration|database|security>/*.e2e-spec.ts` → `npm run test:e2e`; tải `test/perf/*.perf-spec.ts` → `npm run test:perf`.
- Backend dựng app thật bằng `createTestApp()` (`test/helpers.ts`, cùng `setupApp` với `main.ts`) và gọi bằng Supertest.
- Frontend: Vitest + Testing Library + jsdom, `src/**/*.test.tsx`; giả backend bằng `mockApi()` (`src/test/mock-api.ts`), không gọi mạng thật.
- E2E trình duyệt + accessibility: Playwright + axe-core trong `e2e/`, chỉ trên stack Docker riêng (`node scripts/e2e-stack.mjs up`, cổng 3100).

## An toàn dữ liệu

- Backend test **chỉ** chạy trên database tên kết thúc `_test` (`test/test-database.ts` ném lỗi nếu khác). `test/global-setup.ts` tạo database nếu chưa có, chạy migration, **xóa sạch** rồi thêm dữ liệu mẫu.
- Playwright chỉ chạy với địa chỉ `localhost` (chốt trong `playwright.config.ts`); không trỏ vào stack `coffeepos` đang dùng hay máy chủ thật. Smoke test (`scripts/smoke.mjs`) **chỉ đọc**.
- Các file e2e chạy lần lượt (`fileParallelism: false`, Playwright `workers: 1`). Test nào đổi dữ liệu dùng chung (giá món…) phải trả lại như cũ trong `finally`; test tự tạo dữ liệu mình cần, không dựa vào thứ tự file.
- Không deploy từ test / CI.

## Viết test

- Tên test là câu tiếng Việt mô tả hành vi.
- Mỗi luật L1–L5 (`.claude/docs/requirements/use-case.md`) có test cho **biên**: `qty` = 0, 1, 50, 51, -1, 1.5, `"2"`; đơn rỗng; size L; chưa đăng nhập; sai vai trò.
- Mỗi lỗi thật có **test hồi quy** tên bắt đầu bằng `LỖI #n` (chạy riêng: `npm run test:regression`).
- Route mới → thêm một dòng vào ma trận quyền `test/auth/authorization-matrix.e2e-spec.ts` (test tự đỏ nếu thiếu).
- Kỳ vọng tiền là **số tính tay** (`2 * (35000 + 6000) + 29000`), không gọi lại hàm đang test để ra kỳ vọng.
- Không lặp test giữa các tầng: luật chi tiết ở unit / API; E2E trình duyệt chỉ cho luồng xuyên suốt.
- Không `it.skip` / `it.only` / nới kỳ vọng / hạ ngưỡng coverage để cho xanh. Đổi luật (ví dụ phụ thu size L) mà test cũ đỏ là **đúng ý đồ**: báo test nào đỏ, rồi mới sửa kỳ vọng theo luật mới.

## CI

- `.github/workflows/ci.yml` chạy khi có Pull Request: job `backend` (static, audit, unit, e2e, perf, build, PostgreSQL service), `frontend` (static, audit, unit/component, build), `e2e` (Docker stack, smoke, Playwright, axe). Có coverage tóm tắt và artifact; **không có deploy**.
