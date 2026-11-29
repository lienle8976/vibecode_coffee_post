# TEST CHECKLIST — CoffeePOS

Theo dõi 15 hạng mục kiểm thử tự động. Cập nhật file này mỗi khi thêm / bỏ / đổi test (rule `.claude/rules/kiem-thu.md`).

**Công nghệ:**
- Backend: NestJS 12 (ESM) + Prisma 7 + PostgreSQL 17.
- Frontend: Next.js 16 (App Router, client components) + React 19 + Tailwind 4.
- Đóng gói: Docker Compose.

**An toàn:**
- Backend test chỉ chạy trên database tên `*_test`.
- E2E chạy trên stack Docker riêng `coffeepos-e2e`: cổng 3100, CSDL trên tmpfs, mật khẩu ngẫu nhiên mỗi lần.
- Smoke test chỉ đọc.
- **Không dùng database production, không có bước deploy.**

## Cách chạy

| Mục đích | Lệnh |
|---|---|
| Tất cả + báo cáo PASS/FAIL + coverage | `node scripts/run-all-tests.mjs` → `reports/TEST_REPORT.md` (`--no-browser` để bỏ Playwright) |
| Backend | `cd backend` → `npm run test:all` (typecheck, lint, unit + e2e kèm coverage), `npm run test:perf`, `npm run test:regression` |
| Frontend | `cd frontend` → `npm run test:all` (typecheck, lint, test + coverage, build) |
| Trình duyệt | `cd e2e` → `npm run stack:up` → `npm test` → `npm run stack:down` |
| Smoke sau deploy | `node scripts/smoke.mjs https://<địa-chỉ>` |
| CI | `.github/workflows/ci.yml`: tự chạy khi tạo / cập nhật Pull Request |

## 15 hạng mục

Ký hiệu: ✅ có test và đang xanh · ⚠️ có nhưng còn hạn chế · ➖ cố ý không làm (kèm lý do).

| # | Hạng mục | Trạng thái | Công cụ | Vị trí | Số test | Kiểm tra gì |
|---|---|---|---|---|---|---|
| 1 | Static Code Analysis | ✅ | `tsc --noEmit`, oxlint (type-aware), ESLint `eslint-config-next` | `backend/`, `frontend/` scripts `typecheck`, `lint` | — | Lỗi kiểu, lỗi lint, Promise bỏ quên, `import type` sai DI… |
| 2 | Unit Testing | ✅ | Vitest | `backend/src/**/*.spec.ts` (9 file), `frontend/src/lib/*.test.ts` (2 file) | 76 + 18 | Tính tiền + size L (`pricing`), schema zod (L1–L3, giá món, đăng nhập), `AuthGuard` (token giả / hết hạn / `alg:none` / vai trò lạ), `AuthService` (so bcrypt cả khi không có tài khoản), `ApiExceptionFilter`, pipe kiểm tra, `databaseUrl`, parser `TEST_CHECKLIST.md`; frontend `money`, `slug`, giờ VN, `NAV` theo vai trò, `api()` (lỗi, mất mạng, 401 → /login) |
| 3 | Component Testing | ✅ | Vitest + Testing Library + jsdom | `frontend/src/**/*.test.tsx` (8 file) | 40 | Bán hàng: giỏ, size L +6.000đ, cộng dồn, ô qty sai viền đỏ, **không gửi giá (L1)**, **bấm THANH TOÁN nhiều lần chỉ 1 request**, lỗi server, đơn GrabFood, XSS hiển thị như chữ; Đăng nhập; AppShell (sai vai trò chuyển trang); Quầy pha (viền đỏ ≥ 10 phút, Đã pha xong); Hóa đơn; Sản phẩm; Kiểm thử (Markdown an toàn XSS, mục lục, chỉ chủ quán) |
| 4 | Integration Testing | ✅ | Vitest + Prisma + PostgreSQL | `backend/test/integration/` | 5 | `OrdersService` gọi thẳng CSDL: transaction không để đơn mồ côi, 20 đơn đồng thời mã không trùng, 2 pha chế bấm xong cùng lúc chỉ 1 thành công, chụp tên món, 2 size cùng món |
| 5 | API Testing | ✅ | Supertest | `backend/test/api/` (6 file) | 52 | Mọi endpoint: mã HTTP, dạng JSON, câu lỗi tiếng Việt; tạo đơn L1–L5; hóa đơn; hàng đợi pha (thứ tự, done 2 lần → 404); sản phẩm (409 trùng tên, 404, ngừng bán → không đặt được); health 503 khi mất CSDL; Swagger khớp code; checklist kiểm thử (UC12) |
| 6 | End-to-End Testing | ✅ | Playwright (Chromium) | `e2e/tests/flows.spec.ts` | 10 | Thu ngân bán → hóa đơn 111.000 đ → pha chế nhận và báo xong; đơn GrabFood; chưa đăng nhập → /login; sai vai trò → chuyển trang; đăng xuất; admin sửa giá → đơn mới giá mới, hóa đơn cũ giữ giá; chủ quán xem màn Kiểm thử, thu ngân bị chặn |
| 7 | Authentication & Authorization | ✅ | Supertest + Vitest | `backend/test/auth/` (2 file) + `auth.guard.spec.ts` | 67 + 10 | **Ma trận 12 route × 5 vai trò** (lấy route từ OpenAPI: thêm route mà quên khai báo quyền → đỏ); cookie HttpOnly / SameSite=Lax / 12h; sửa `role` trong token, khóa đoán được, token hết hạn, Bearer header không được chấp nhận |
| 8 | Database Testing | ✅ | Vitest + Prisma + `prisma migrate diff` | `backend/test/database/` (2 file) | 26 | 5 CHECK viết tay (qty 1–50, `line_total = unit_price × qty`, giá ≥ 0…), UNIQUE, khóa ngoại RESTRICT, **migration khớp `schema.prisma`**, seed chạy lại không ghi đè, mật khẩu lưu dạng bcrypt; `database/schema.sql` khớp migration; 4 báo cáo `database/queries/` chạy được ở chế độ chỉ đọc và tổng tiền đúng |
| 9 | Security Testing | ✅ | Supertest + `npm audit` | `backend/test/security/` + CI `npm audit --audit-level=moderate` | 12 | Không response nào lộ mã băm; SQL injection; mass assignment (`createdById`, `status`, `total`, `unitPrice`…); XSS lưu trữ; JSON hỏng / body > 100 KB / > 50 dòng; **LỖI #4 X-Powered-By**; audit 0 lỗ hổng |
| 10 | Performance & Load | ✅ | autocannon | `backend/test/perf/` | 4 | 500 đơn với 10 kết nối song song: p99 < 500 ms, 0 lỗi; danh sách món (2.000 lượt); hàng đợi pha (1.000 lượt); đăng nhập bcrypt (50 lượt) → `reports/perf.json` |
| 11 | Accessibility | ✅ | axe-core + Playwright (WCAG 2.1 A/AA) | `e2e/tests/a11y.spec.ts` | 6 | Đăng nhập, Bán hàng + hộp thoại size + giỏ, Hóa đơn, Quầy pha, Sản phẩm + form, Kiểm thử: chặn lỗi mức serious / critical |
| 12 | Regression Testing | ✅ | Vitest `-t "LỖI #"` + toàn bộ suite ở mỗi PR | test tên `LỖI #n` | 8 + 1 E2E | LỖI #1 thiếu kiểm tra đăng nhập, #2 qty âm / thập phân / chuỗi, #3 giá từ trình duyệt, #4 header lộ công nghệ (`.claude/docs/requirements/use-case.md` mục 7) |
| 13 | Smoke Testing | ✅ | Node `fetch` | `scripts/smoke.mjs` | 5 (+1 khi có `SMOKE_USER`) | health + CSDL, trang đăng nhập, guard bật (401), OpenAPI; **chỉ đọc** nên chạy được trên mọi môi trường |
| 14 | Test Coverage Reporting | ✅ | `@vitest/coverage-v8` | `backend/coverage/{unit,e2e}/`, `frontend/coverage/` (html, lcov, json) | — | Có ngưỡng chặn (bảng dưới); CI ghi bảng coverage vào trang tóm tắt và lưu artifact |
| 15 | CI/CD Automated Testing | ⚠️ | GitHub Actions | `.github/workflows/ci.yml` | 3 job | Chạy khi có PR: `backend` (PostgreSQL service), `frontend`, `e2e` (Docker + Playwright). Đã đưa lên GitHub (`lienle8976/vibecode_coffee_post`), cần theo dõi lần chạy đầu; **không có deploy** |

**Tổng: 321 test / bước tự động** (backend 76 unit + 162 cần CSDL + 4 perf; frontend 58; Playwright 16; smoke 5).

### Tránh trùng lặp

- Luật L1–L5 kiểm **chi tiết** ở unit (schema, `pricing`) và API (`orders.e2e-spec.ts`).
- E2E trình duyệt chỉ đi các luồng xuyên suốt, không lặp lại từng giá trị biên.
- Phân quyền chi tiết nằm trong ma trận (`authorization-matrix`). API test không lặp lại 401/403 cho từng route, trừ test hồi quy LỖI #1.
- Component test giả backend (`mockApi`), để kiểm giao diện độc lập. Kết nối thật giữa hai phía do E2E kiểm.

## Ngưỡng coverage (đỏ nếu thấp hơn)

| Bộ | Lines | Statements | Functions | Branches | Ghi chú |
|---|---|---|---|---|---|
| Backend unit | 90% | 90% | 90% | 85% | Chỉ đo logic thuần: `pricing`, schema, guard, auth service, `common/`, `database-url` |
| Backend e2e | 90% | 90% | 90% | 75% | Toàn bộ `src/` trừ code sinh tự động, `main.ts`, seed. Branches thấp hơn vì TypeScript sinh nhánh cho mỗi decorator |
| Frontend | 70% | 70% | 70% | 70% | `lib/`, `components/`, các `page.tsx` |

## Kết quả lần chạy gần nhất

29/11/2026, chạy trên máy phát triển (Windows 11, Node 26, Docker Desktop) bằng `node scripts/run-all-tests.mjs`, với database `coffeepos_test` và stack E2E riêng. **Kết quả: 13/13 bước PASS.**

| Bộ | Kết quả |
|---|---|
| Static analysis backend + frontend | ✅ 0 lỗi (tsc, oxlint, ESLint) |
| Backend unit | ✅ 76/76 |
| Backend cần CSDL (API, auth, integration, DB, security) | ✅ 162/162 |
| Regression `LỖI #` | ✅ 8/8 |
| Performance | ✅ 4/4 |
| Frontend unit + component | ✅ 58/58 |
| `next build` | ✅ |
| Smoke (stack E2E) | ✅ 5/5 |
| Playwright E2E + accessibility | ✅ 16/16 (10 + 6) |
| `npm audit` backend / frontend / e2e | ✅ 0 lỗ hổng |

| Coverage | Lines | Statements | Functions | Branches |
|---|---|---|---|---|
| Backend unit | 100% (114/114) | 100% (133/133) | 100% (28/28) | 93.0% (80/86) |
| Backend e2e | 98.2% (218/222) | 96.4% (241/250) | 100% (71/71) | 77.8% (84/108) |
| Frontend | 92.3% (265/287) | 91.2% (301/330) | 84.8% (117/138) | 85.2% (161/189) |

| Hiệu năng (autocannon, app trong tiến trình) | Lượt | req/s | p50 | p99 | Lỗi |
|---|---|---|---|---|---|
| `POST /api/orders` (10 kết nối) | 500 | 250 | 24 ms | 109 ms | 0 |
| `GET /api/products` (20 kết nối) | 2.000 | 1.000 | 11 ms | 17 ms | 0 |
| `GET /api/orders` (10 kết nối) | 1.000 | 500 | 19 ms | 28 ms | 0 |
| `POST /api/auth/login` (5 kết nối, bcrypt) | 50 | 13 | 401 ms | 435 ms | 0 |

Quán cần khoảng 150 đơn/ngày (cao điểm khoảng 1 đơn/phút), nên `POST /api/orders` còn dư gấp hàng nghìn lần.

## Lỗi tìm thấy và đã sửa khi dựng bộ test

| Hạng mục | Lỗi | Sửa |
|---|---|---|
| 1 Static (npm) | `@testing-library/jest-dom@8` đòi `vitest` 5 trong khi dự án dùng 4 → `npm install` / `npm ci` lỗi ERESOLVE | Hạ về `jest-dom@6.10` (không ràng buộc peer) |
| 9 Security | API trả `X-Powered-By: Express`, Next.js trả `X-Powered-By: Next.js` | `setupApp()` tắt `x-powered-by`; `poweredByHeader: false`. Test **LỖI #4** |
| 9 Security (audit) | `effect@3.20.0` (thư viện con của Prisma CLI, đi vào image) có lỗi ReDoS mức high; `@nestjs/mau` (không dùng) kéo theo `tmp`, `undici` có nhiều lỗ hổng | `overrides.effect = 3.22.5`; gỡ `@nestjs/mau`; autocannon lên v9 → `npm audit`: 0 lỗ hổng ở cả backend, frontend, e2e |
| 11 Accessibility | Bảng Markdown cuộn ngang ở màn Kiểm thử không nhận focus bàn phím (`scrollable-region-focusable`) | Khung cuộn `tabIndex=0`, `role=region` + nhãn |
| 11 Accessibility | Chữ phụ `stone-500` trên nền `stone-100` (4.40:1); nhãn GrabFood chữ trắng trên `#00b14f` (2.84:1); ShopeeFood `#ee4d2d` (3.66:1) | Chữ phụ → `stone-600` (6.99:1); `grab` → `#00843d` (4.81:1); `shopee` → `#c9381b` (5.17:1) |

## Rủi ro còn lại / đề xuất (chưa làm, cần chủ quán quyết)

| Mức | Vấn đề | Đề xuất |
|---|---|---|
| Cao | Không giới hạn số lần đăng nhập sai: dò mật khẩu được (mật khẩu mẫu `123456`) | `@nestjs/throttler` cho `POST /api/auth/login`; bắt đổi mật khẩu mẫu trước khi dùng thật |
| Trung bình | Phiên JWT không thu hồi được: đăng xuất chỉ xóa cookie; tài khoản bị khóa / đổi vai trò vẫn dùng phiên cũ tới 12 giờ | Kiểm `isActive` + vai trò trong CSDL ở `AuthGuard` (thêm 1 truy vấn mỗi request), hoặc rút hạn phiên |
| Trung bình | Chưa có header bảo mật (CSP, `X-Frame-Options`, HSTS) | `helmet` cho backend, `headers()` trong `next.config.ts` |
| Thấp | Swagger `/api/docs` công khai (lộ cấu trúc API, không lộ dữ liệu) | Tắt bằng biến môi trường ở production |
| Thấp | Nút THANH TOÁN vẫn bấm được khi ô số lượng sai (server trả 400 nên không sai tiền) | Khóa nút khi có dòng `qty` không hợp lệ |
| Thấp | Danh sách "đã pha xong" sắp theo giờ tạo, không theo giờ xong | Sắp theo `completedAt` nếu màn hình cần |
| — | Hiệu năng đo trong tiến trình trên máy phát triển, không phải phần cứng quầy | Chạy `npm run test:perf` trên máy chủ thật trước khi mở bán |
| — | CI chưa chạy xanh lần nào trên GitHub | Theo dõi lần chạy đầu ở tab Actions của repo; tạo PR thử; bật "Require status checks" (`backend`, `frontend`, `e2e`) cho `main` |
