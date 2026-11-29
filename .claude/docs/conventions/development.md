# Hướng dẫn phát triển

## Yêu cầu

Docker Desktop (Compose v2), Node.js ≥ 22.12 (khuyên dùng 24), Git.

## Chạy toàn bộ bằng Docker

```powershell
Copy-Item .env.example .env     # rồi điền POSTGRES_PASSWORD (chữ + số) và JWT_SECRET (≥ 32 ký tự)
docker compose up -d --build    # lần đầu: build image, chạy migration, thêm dữ liệu mẫu
```

- Mở http://localhost:3000, đăng nhập `thungan1` / `123456`.
- API trực tiếp: http://localhost:4000/api/health (chỉ mở cho máy này).
- Swagger (xem và thử API): http://localhost:3000/api/docs — gọi `POST /api/auth/login` trước để có cookie phiên.
- Xem log: `docker compose logs -f backend`. Dừng: `docker compose down`. Xóa cả dữ liệu: `docker compose down -v`.
- Sửa code xong: `docker compose up -d --build` để build lại image.

## Phát triển ngoài Docker (sửa code, tự nạp lại)

```powershell
docker compose up -d db                       # chỉ bật PostgreSQL (cổng 127.0.0.1:5434)

cd backend
npm install                                   # npm 11 có thể hỏi cho phép script cài đặt: npm install-scripts approve <gói>
npm run db:deploy                             # áp dụng migration
npm run db:seed                               # dữ liệu mẫu (bỏ qua nếu đã có)
npm run start:dev                             # http://localhost:4000

cd ../frontend
npm install
npm run dev                                   # http://localhost:3000 (/api/* chuyển sang :4000)
```

Backend đọc `../.env` và tự ghép chuỗi kết nối từ `POSTGRES_*` + `DB_PORT` (hoặc dùng `DATABASE_URL` nếu đặt).

## Lệnh npm

**backend/**

| Lệnh | Tác dụng |
|---|---|
| `npm run start:dev` | Chạy API, tự nạp lại khi sửa |
| `npm run build` / `start:prod` | `prisma generate` + `nest build` / chạy `dist/main.js` |
| `npm run typecheck` · `npm run lint` | `tsc --noEmit` · oxlint |
| `npm test` · `npm run test:cov` | Unit test (Vitest), không cần CSDL · kèm coverage → `coverage/unit/` |
| `npm run test:e2e` · `test:e2e:cov` | Mọi test cần CSDL trên database `*_test` (tự tạo, tự migrate, **xóa sạch** mỗi lần chạy) · kèm coverage → `coverage/e2e/` |
| `npm run test:api` · `test:auth` · `test:integration` · `test:db` · `test:security` | Chạy riêng từng hạng mục (`test:security` có thêm `npm audit`) |
| `npm run test:regression` | Chỉ các test hồi quy `LỖI #n` |
| `npm run test:perf` | Load test (autocannon) → `reports/perf.json` |
| `npm run test:all` | typecheck + lint + unit + e2e kèm coverage |
| `npm run db:migrate -- --name <ten>` | Sinh migration mới từ `schema.prisma` (máy phát triển) |
| `npm run db:deploy` · `db:seed` · `db:generate` | Áp dụng migration · dữ liệu mẫu · sinh Prisma Client |

**frontend/**

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` · `npm start` | Build standalone · chạy bản build |
| `npm run typecheck` · `npm run lint` | `next typegen` (sinh kiểu `LayoutProps`, `PageProps` vào `.next/types`, cần trên máy sạch như CI) + `tsc --noEmit` · ESLint |
| `npm test` · `npm run test:cov` | Unit + component test (Vitest + Testing Library, jsdom) · kèm coverage → `coverage/` |
| `npm run test:all` | typecheck + lint + test kèm coverage + build |

**e2e/** (Playwright, cần Docker; lần đầu: `npm install; npx playwright install chromium`)

| Lệnh | Tác dụng |
|---|---|
| `npm run stack:up` · `stack:down` | Bật / tắt stack Docker riêng `coffeepos-e2e` (http://localhost:3100, CSDL tạm, không đụng stack đang dùng) |
| `npm test` · `test:e2e` · `test:a11y` | Tất cả · luồng nghiệp vụ · quét accessibility (axe) → `reports/html/` |
| `npm run smoke` | Smoke test (chỉ đọc) vào stack E2E |

**Gốc**

| Lệnh | Tác dụng |
|---|---|
| `node scripts/run-all-tests.mjs [--no-browser]` | Chạy cả 15 hạng mục, xuất `reports/TEST_REPORT.md` (PASS / FAIL + coverage) |
| `node scripts/smoke.mjs [url]` | Smoke test chỉ đọc (mặc định http://localhost:3000); thêm `SMOKE_USER` / `SMOKE_PASSWORD` để thử đăng nhập |
| `node scripts/coverage-summary.mjs` | Bảng coverage Markdown từ các lần chạy `test:cov` |
| `node database/scripts/query.mjs <tên>` | Báo cáo SQL chỉ đọc (doanh thu theo ngày / món / nguồn, đơn chờ lâu) — `database/README.md` |
| `node database/scripts/backup.mjs` · `restore.mjs <file> --xac-nhan` | Sao lưu / phục hồi CSDL (`database/backups/`, không commit) |
| `node database/scripts/export-schema.mjs` | Sinh lại `database/schema.sql` sau khi thêm migration |

## Biến môi trường (`.env` ở gốc)

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `POSTGRES_DB`, `POSTGRES_USER` | Không | Mặc định `coffeepos` |
| `POSTGRES_PASSWORD` | Có | Mật khẩu PostgreSQL (chỉ chữ + số vì được ghép vào URL) |
| `DB_PORT`, `BACKEND_PORT`, `FRONTEND_PORT` | Không | Cổng mở ra máy: 5434, 4000, 3000 |
| `JWT_SECRET` | Có | Khóa ký phiên, ≥ 32 ký tự |
| `COOKIE_SECURE` | Không | `true` khi chạy sau HTTPS |
| `SEED_ON_START` | Không | `true`: thêm dữ liệu mẫu khi CSDL trống |
| `DATABASE_URL` | Không | Ghi đè chuỗi kết nối (CI, máy chủ) |
| `TEST_DATABASE_URL` | Không | Database cho e2e; tên phải kết thúc `_test` |
| `TEST_CHECKLIST_PATH` | Không | Đường dẫn `TEST_CHECKLIST.md` cho màn Kiểm thử (Docker: `/app/docs/TEST_CHECKLIST.md`, file mount read-only; ngoài Docker tự tìm `../TEST_CHECKLIST.md`) |
| `E2E_BASE_URL` | Không | Địa chỉ cho Playwright (mặc định http://localhost:3100; chỉ nhận `localhost`) |

## Làm việc với Claude Code

```
.claude/
  agents/          # code-reviewer (backend + test), ui-reviewer (Next.js)
  commands/        # /cap-nhat-doc, /commit, /kiem-tra, /review
  docs/            # api, architecture, conventions, requirements, ui-ux
  hooks/           # session-start, protect-files, block-dangerous, nhac-cap-nhat-docs (Node .mjs)
  output-styles/   # giang-vien, ngan-gon (chọn bằng /output-style)
  rules/           # backend, frontend, kiem-thu, nghiep-vu-ban-hang, bao-mat, cap-nhat-tai-lieu
  skills/          # tinh-nang, sua-loi, tao-api, thay-doi-csdl, viet-test, thiet-lap-ci
  settings.json
backend/.claude/skills/   # skill chính thức nestjs* do Nest CLI cài
```

Quy trình gợi ý:

1. `/tinh-nang <mô tả>` hoặc `/sua-loi <mô tả>`: test trước → code → tài liệu → chạy test.
2. `/kiem-tra`: typecheck, lint, test cả backend và frontend.
3. `/review`: agent `code-reviewer` và `ui-reviewer` rà phần vừa làm.
4. `docker compose up -d --build` và thử bằng tay với tài khoản mẫu.
5. `/commit`.
