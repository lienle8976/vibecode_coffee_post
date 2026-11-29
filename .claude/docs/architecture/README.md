# Kiến trúc CoffeePOS

> Số mục cố định, vì `.claude/rules/cap-nhat-tai-lieu.md` tham chiếu theo số.

## 1. Công nghệ

| Thành phần | Lựa chọn | Phiên bản |
|---|---|---|
| CSDL | PostgreSQL (Docker image `postgres:17-alpine`) | 17 |
| Backend | NestJS (ESM), Express adapter | 12 |
| ORM | Prisma, generator `prisma-client` + driver adapter `@prisma/adapter-pg` | 7.10 |
| Kiểm tra input | zod qua `StandardSchemaValidationPipe` của Nest | 4 |
| Xác thực | `@nestjs/jwt` + `bcryptjs`, JWT trong cookie httpOnly | |
| Tài liệu API | `@nestjs/swagger` (OpenAPI 3, schema sinh từ zod), UI tại `/api/docs` | 12.1 |
| Frontend | Next.js App Router (`cacheComponents`, `output: standalone`) + React + Tailwind | 16.4 / 19 / 4 |
| Test backend | Vitest + Supertest (`@nestjs/testing`) | 4 |
| Lint | oxlint (backend), ESLint `eslint-config-next` (frontend) | |
| Đóng gói | Docker Compose, image `node:24-alpine` | |

## 2. Thành phần

```
Trình duyệt ──► frontend (Next.js :3000)
                  ├─ trang: /login /checkout /receipt/[code] /bar /products /test-checklist   (client components)
                  └─ rewrites /api/*  ──►  backend (NestJS :4000, prefix /api)
                                              ├─ AuthGuard toàn cục (cookie JWT, @Public, @Roles)
                                              ├─ StandardSchemaValidationPipe (zod) → 400 { error, details }
                                              ├─ AuthModule · ProductsModule · OrdersModule · TestChecklistModule · HealthController
                                              ├─ Swagger UI /api/docs, OpenAPI /api/docs-json (swagger.ts)
                                              ├─ ApiExceptionFilter → { error }
                                              └─ PrismaService (adapter pg) ──► PostgreSQL (:5432 trong Docker)
```

Trình duyệt chỉ nói chuyện với frontend (cùng nguồn) nên cookie phiên httpOnly hoạt động mà không cần CORS. Backend và CSDL chỉ mở cổng cho `127.0.0.1`.

## 3. Luồng tạo đơn (`POST /api/orders`)

1. `/checkout`: thu ngân chọn món → hộp thoại size + số lượng → giỏ. Bấm **THANH TOÁN** (nút khóa trong lúc gửi) → `POST /api/orders` body `{ items: [{ productId, size, qty }], source, externalCode? }`.
2. `AuthGuard`: không có / sai cookie → `401`; vai trò ngoài `CASHIER`, `MANAGER`, `ADMIN` → `403` (L4).
3. `createOrderSchema` (zod): `items` ≥ 1 (L3), `qty` số nguyên 1–50 (L2), size S/M/L; **bỏ** `price`, `total` và mọi trường lạ (L1) → sai thì `400 { error, details }`.
4. `OrdersService.create`: đọc giá các món **đang bán** bằng một câu `findMany({ id: { in } })`; thiếu món → `400`.
5. `priceOrder()` (hàm thuần): `unitPrice = price + SIZE_SURCHARGE[size]`, `lineTotal = unitPrice × qty`, `total = Σ`.
6. `prisma.$transaction`: tạo `orders` + `order_items` (chụp tên, đơn giá), rồi đặt mã `CP-` + id đệm 6 số.
7. Trả `201` + đơn đầy đủ → trình duyệt sang `/receipt/CP-000123` để in.

## 4. Quy tắc tính tiền

- `SIZE_SURCHARGE = { S: 0, M: 0, L: 6000 }` trong `backend/src/orders/pricing.ts` — **chỗ duy nhất** khai báo phụ thu; API `GET /api/products` trả kèm để giao diện hiển thị.
- Tiền là số nguyên VND ở mọi tầng (Prisma `Int`, CSDL `INTEGER`).
- Đơn giá chụp vào `order_items.unit_price` nên hóa đơn cũ không đổi khi admin sửa giá; CSDL kiểm `line_total = unit_price * qty`.

## 5. Xác thực và phân quyền

- `POST /api/auth/login` → kiểm bcrypt (so cả mã băm giả khi không có tài khoản) → ký JWT `{ sub, username, fullName, role }` hạn 12 giờ → cookie `coffeepos_session` (`httpOnly`, `sameSite=lax`, `secure` theo `COOKIE_SECURE`).
- `AuthGuard` (`APP_GUARD`) chạy cho **mọi** route: `@Public()` bỏ qua; còn lại cần cookie hợp lệ, gắn `req.user`, kiểm `@Roles(...)`.
- Vai trò `ADMIN`, `MANAGER`, `CASHIER`, `BARISTA`; ma trận quyền: cột "Quyền" trong `.claude/docs/api/README.md`.
- Frontend: `AppShell` gọi `GET /api/auth/me`, hiện menu theo vai trò, sai vai trò thì chuyển trang; `api()` gặp 401 thì về `/login`.

## 6. Kiểm thử

Danh sách 15 hạng mục, số test và trạng thái: **`TEST_CHECKLIST.md`** ở gốc. Chạy tất cả + xuất báo cáo: `node scripts/run-all-tests.mjs` → `reports/TEST_REPORT.md`.

| Tầng | Vị trí | Chạy | Cần gì |
|---|---|---|---|
| Static | tsc + oxlint (backend), tsc + ESLint (frontend) | `npm run typecheck`, `npm run lint` | — |
| Unit backend | `backend/src/**/*.spec.ts` | `npm test` · `test:cov` | Không CSDL (`DATABASE_URL` trỏ cổng 1 để lỡ kết nối là đỏ) |
| Unit + component frontend | `frontend/src/**/*.test.{ts,tsx}` (Vitest + Testing Library + jsdom) | `npm test` · `test:cov` | Không backend (`src/test/mock-api.ts` giả `fetch`) |
| API · Auth · Integration · DB · Security | `backend/test/{api,auth,integration,database,security}/*.e2e-spec.ts` | `npm run test:e2e` (hoặc `test:api`, `test:auth`, `test:integration`, `test:db`, `test:security`) · `test:e2e:cov` | PostgreSQL, database `*_test` |
| Regression | Test tên `LỖI #n` | `npm run test:regression` | như trên |
| Performance | `backend/test/perf/*.perf-spec.ts` (autocannon) | `npm run test:perf` → `reports/perf.json` | như trên |
| E2E trình duyệt + Accessibility | `e2e/tests/flows.spec.ts`, `a11y.spec.ts` (Playwright + axe-core) | `cd e2e; npm run stack:up; npm test; npm run stack:down` | Docker; stack riêng `coffeepos-e2e` cổng 3100 |
| Smoke | `scripts/smoke.mjs` (chỉ đọc) | `node scripts/smoke.mjs <url>` | Hệ thống đang chạy |

- `test/test-database.ts`: lấy `TEST_DATABASE_URL`, hoặc tự thêm `_test` vào tên database chính; tên **phải** kết thúc `_test`.
- `test/global-setup.ts`: tạo database test nếu chưa có → `prisma migrate deploy` → xóa sạch → thêm dữ liệu mẫu. `test/helpers.ts`: `createTestApp()`, `loginCookie()`, `loginAll()`.
- Stack E2E (`docker-compose.e2e.yml` + `scripts/e2e-stack.mjs`): project Compose riêng, CSDL trên tmpfs, mật khẩu / `JWT_SECRET` ngẫu nhiên mỗi lần; `playwright.config.ts` từ chối chạy nếu địa chỉ không phải `localhost`.
- Coverage (v8) có ngưỡng: backend unit 90% lines, backend e2e 90% lines / 75% branches, frontend 70%. Bảng tổng hợp: `node scripts/coverage-summary.mjs`.

## 7. Docker và CI/CD

```
docker compose up -d --build
  db        postgres:17-alpine, volume db_data, healthcheck pg_isready
  backend   build ./backend → entrypoint: prisma migrate deploy → seed (nếu SEED_ON_START và CSDL trống) → node dist/main.js
            healthcheck GET /api/health
  frontend  build ./frontend (ARG BACKEND_URL=http://backend:4000) → node server.js (standalone)
            chỉ khởi động khi backend healthy
```

CI: `.github/workflows/ci.yml`, chạy khi có Pull Request, push `main` hoặc bấm tay. **Không có bước deploy.**

```
backend   PostgreSQL service → npm ci → typecheck → lint → npm audit → unit+cov → e2e+cov → perf → build
frontend  npm ci → typecheck → lint → npm audit → unit/component+cov → next build
e2e       (cần backend + frontend xanh) docker compose build + up stack riêng → smoke → Playwright E2E + axe → down
```

Mỗi job ghi bảng coverage vào trang tóm tắt của lần chạy và lưu `coverage/`, `reports/` (JUnit, HTML Playwright, `perf.json`) thành artifact 14 ngày. Chặn merge khi đỏ: bật "Require status checks" (`backend`, `frontend`, `e2e`) cho nhánh `main` trên GitHub.

## 8. Quyết định thiết kế

| Quyết định | Lý do | Đánh đổi |
|---|---|---|
| `AuthGuard` toàn cục + `@Public()` thay vì gắn guard từng route | Không thể "quên" kiểm tra đăng nhập như lỗi thật của bản cũ | Route công khai phải nhớ gắn `@Public()` |
| zod (Standard Schema) thay vì class-validator | Tự bỏ trường lạ (`price`), không ép `"2"` thành số, schema là giá trị thuần dễ unit test | Khác mẫu DTO class quen thuộc của Nest |
| Tính tiền là hàm thuần `pricing.ts` | Unit test nhanh, trả lời được "sửa giá có tính sai không" | Service phải đọc giá rồi truyền vào |
| Ràng buộc CHECK trong CSDL song song với zod | Lớp chặn thứ hai nếu sau này có đường ghi khác | Viết tay trong migration (Prisma không khai báo được) |
| JWT trong cookie httpOnly, frontend gọi cùng nguồn qua rewrites | JavaScript không đọc được token; không cần CORS | Địa chỉ backend phải biết lúc build frontend |
| Seed chỉ chạy khi CSDL trống | Khởi động lại container không ghi đè giá admin đã sửa | Muốn dữ liệu mẫu lại phải `docker compose down -v` |
| Bỏ `@nestjs/observe` mà Nest CLI cài sẵn | Không gửi dữ liệu theo dõi ra dịch vụ ngoài khi chưa cần | Muốn giám sát production phải thêm lại |
| Swagger đặt ở `/api/docs`, luôn bật | Mở được qua frontend (cùng nguồn, cookie phiên dùng được khi thử API); tài liệu sinh từ zod nên không lệch code | Ai vào được frontend đều xem được cấu trúc API (không lộ dữ liệu / bí mật; muốn ẩn ở production thì bọc `setupSwagger` bằng biến môi trường) |
| Từ chối script cài đặt của `@scarf/scarf` (đi kèm `swagger-ui-dist`) | Script chỉ gửi thống kê lượt tải ra ngoài, không cần cho Swagger | Không có |
| `overrides: { effect: 3.22.5 }` trong `backend/package.json`; gỡ `@nestjs/mau` | `npm audit`: `effect@3.20.0` (thư viện con của Prisma CLI) có lỗ ReDoS, bản vá cùng nhánh 3.x; `@nestjs/mau` (CLI deploy lên Mau, không dùng) kéo theo `tmp`, `undici` có lỗ hổng | Khi nâng Prisma phải xem lại / bỏ override |
| E2E trình duyệt chạy trên stack Docker riêng (`coffeepos-e2e`, CSDL tmpfs) thay vì stack đang dùng | Test tạo đơn / sửa giá không làm bẩn dữ liệu thật; build đúng image sẽ chạy | Lần đầu build image mất vài phút |
| Ma trận phân quyền lấy danh sách route từ OpenAPI | Thêm route mới mà quên khai báo quyền trong test → đỏ ngay | Route ẩn khỏi Swagger sẽ không bị bắt |
| Thư mục `database/` ở gốc chỉ chứa `schema.sql` sinh tự động, báo cáo SQL, script sao lưu; migration vẫn ở `backend/prisma/` | Image backend tự chạy `prisma migrate deploy` và build context chỉ là `backend/`; một nguồn sự thật, test chặn `schema.sql` lệch | Phải nhớ chạy `export-schema.mjs` (test đỏ nhắc) |
| Màn "Kiểm thử" đọc `TEST_CHECKLIST.md` qua API `@Roles('ADMIN')`; file mount read-only vào backend (`TEST_CHECKLIST_PATH`) | Checklist có danh sách rủi ro bảo mật, nếu nhúng vào bundle Next.js thì ai tải JS cũng đọc được. Mount đúng 1 file: sửa xong thấy ngay không cần build, không lộ thư mục gốc (có `.env`) | Chạy backend ngoài Docker phải đứng trong `backend/` (tự tìm `../TEST_CHECKLIST.md`); một số trình soạn thảo ghi file bằng cách thay file mới → cần `docker compose restart backend` |
| Màu nguồn đơn đậm hơn màu thương hiệu (`grab` `#00843d`, `shopee` `#c9381b`), chữ phụ `stone-600` | axe (WCAG 2.1 AA) báo tương phản < 4.5:1 với màu gốc | Hơi khác màu app gốc |

## 9. Hướng mở rộng

- Deploy tự động sau khi CI xanh (skill `thiet-lap-ci` mục 3–4)
- Khóa tài khoản / đổi vai trò có hiệu lực ngay: hiện phiên JWT còn dùng được tới khi hết hạn 12 giờ (`TEST_CHECKLIST.md` › rủi ro)
- Tích hợp đơn GrabFood / ShopeeFood tự động (webhook) thay vì nhập tay
- Báo cáo doanh thu theo ngày / món / nguồn đơn
- Giới hạn số lần đăng nhập sai (`@nestjs/throttler`)
