# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong dự án này.

## Tổng quan

**CoffeePOS**: phần mềm bán hàng của quán cà phê (khoảng 150 đơn/ngày, cao điểm 7h–9h, 2 quầy thu ngân, có đơn GrabFood / ShopeeFood). Trọng tâm là **màn bán hàng và API tạo đơn `POST /api/orders`**, nơi tiền đi qua nhiều nhất, cùng **test tự động và CI/CD** để chặn code lỗi trước khi lên máy bán hàng.

- Yêu cầu, luật bán hàng L1–L5, lỗi thật của bản cũ: `.claude/docs/requirements/use-case.md`; sơ đồ use case: `.claude/docs/requirements/diagrams/`; wireframe: `.claude/docs/ui-ux/wireframe-man-hinh.drawio`.
- Trả lời người dùng, comment, thông báo lỗi API và chữ trên giao diện viết **tiếng Việt**. **Không tự commit**: chỉ commit khi người dùng gõ `/commit`.
- **Mọi thay đổi phải cập nhật `.claude/docs/` trong cùng lượt làm**: xem `.claude/rules/cap-nhat-tai-lieu.md`.

## Công nghệ

| Phần | Công nghệ | Thư mục |
|---|---|---|
| CSDL | PostgreSQL 17 (Docker) | `docker-compose.yml` |
| Backend | **NestJS 12** (ESM) + **Prisma 7** (driver adapter `pg`) + zod 4 + JWT trong cookie httpOnly; test bằng **Vitest** | `backend/` |
| Frontend | **Next.js 16** (App Router, `cacheComponents`) + React 19 + Tailwind 4, `output: standalone` | `frontend/` |
| Đóng gói | Docker Compose: `db` → `backend` (migrate + seed + API) → `frontend` | gốc |

- Nest 12 và Next 16 mới hơn kiến thức có sẵn: đọc `backend/AGENTS.md` + skill `nestjs*` trong `backend/.claude/skills/`, và `frontend/AGENTS.md` + `frontend/node_modules/next/dist/docs/` **trước khi** dùng API chưa chắc.
- Trình duyệt chỉ gọi `/api/*` cùng nguồn; Next.js chuyển tiếp sang backend (`rewrites` trong `frontend/next.config.ts`, địa chỉ backend truyền **lúc build** bằng `BACKEND_URL`).

## Lệnh thường dùng

```powershell
# Toàn bộ bằng Docker (cần file .env ở gốc, sao chép từ .env.example)
docker compose up -d --build        # http://localhost:3000 · API: http://localhost:4000/api/health · Swagger: http://localhost:3000/api/docs
docker compose logs -f backend      # xem log; tắt: docker compose down (thêm -v để xóa dữ liệu)

# Phát triển ngoài Docker (CSDL vẫn chạy bằng: docker compose up -d db)
cd backend;  npm install; npm run db:deploy; npm run db:seed; npm run start:dev   # :4000
cd frontend; npm install; npm run dev                                              # :3000

# Kiểm tra trước khi báo xong (15 hạng mục: TEST_CHECKLIST.md)
cd backend;  npm run typecheck; npm run lint; npm run test:cov; npm run test:e2e:cov   # e2e cần CSDL (database *_test)
cd frontend; npm run typecheck; npm run lint; npm run test:cov; npm run build
cd e2e;      npm run stack:up; npm test; npm run stack:down     # Playwright + axe trên stack Docker riêng :3100
node scripts/run-all-tests.mjs                                  # chạy tất cả → reports/TEST_REPORT.md

# CSDL (database/README.md)
node database/scripts/query.mjs doanh-thu-theo-ngay            # báo cáo chỉ đọc
node database/scripts/backup.mjs                               # sao lưu → database/backups/ (không commit)
node database/scripts/export-schema.mjs                        # sau khi thêm migration: sinh lại database/schema.sql
```

Tài khoản mẫu (mật khẩu `123456`): `admin` (chủ quán), `quanly` (quản lý), `thungan1` (thu ngân), `phache1` (pha chế).

## Cấu trúc thư mục

```
docker-compose.yml, .env.example
backend/
  prisma/schema.prisma, prisma/migrations/   # đổi bảng: sửa schema → npm run db:migrate -- --name <ten>
  prisma.config.ts                            # Prisma CLI; chuỗi kết nối từ DATABASE_URL hoặc POSTGRES_* trong ../.env
  src/main.ts, setup-app.ts, app.module.ts, config.ts (đọc env một chỗ), swagger.ts (/api/docs)
  src/auth/        # đăng nhập, AuthGuard toàn cục (@Public, @Roles), roles.ts
  src/products/    # UC11 quản lý sản phẩm
  src/orders/      # UC02 tạo đơn, hóa đơn, quầy pha; pricing.ts = HÀM THUẦN tính tiền
  src/test-checklist/  # UC12 GET /api/test-checklist (chỉ ADMIN): đọc TEST_CHECKLIST.md (Docker: mount read-only)
  src/common/      # bộ lọc lỗi → { error, details }, pipe kiểm tra zod
  src/generated/   # Prisma Client sinh tự động — KHÔNG sửa, không commit
  src/seed*.ts     # dữ liệu mẫu (chỉ thêm khi CSDL trống)
  test/            # cần CSDL *_test: api/ auth/ integration/ database/ security/ (Vitest + Supertest), perf/ (autocannon); helpers.ts
  Dockerfile, docker-entrypoint.sh
frontend/
  src/app/         # login, checkout (bán hàng), receipt/[code], bar (quầy pha), products, test-checklist (chủ quán) — *.test.tsx cạnh page
  src/components/  # app-shell (thanh trên + kiểm tra phiên), ui (lớp Tailwind dùng chung, Modal, Alert)
  src/lib/         # api.ts (gọi /api), format.ts (tiền, giờ, nhãn), types.ts
  src/test/        # mock-api.ts (giả fetch), router.ts (giả router Next) cho component test
  Dockerfile
database/          # schema.sql (SINH TỪ migration, không sửa tay), queries/ (báo cáo chỉ đọc), scripts/ (backup, restore, query, export-schema)
e2e/               # Playwright: tests/flows.spec.ts (E2E), tests/a11y.spec.ts (axe) — chạy trên stack docker-compose.e2e.yml
scripts/           # e2e-stack.mjs, smoke.mjs (chỉ đọc), run-all-tests.mjs, coverage-summary.mjs
.github/workflows/ci.yml   # CI khi có Pull Request (không deploy)
TEST_CHECKLIST.md          # 15 hạng mục kiểm thử: vị trí, số test, trạng thái, rủi ro còn lại
```

## Quy ước cốt lõi

- **Vai trò:** `ADMIN` (chủ quán) / `MANAGER` / `CASHIER` / `BARISTA`. `AuthGuard` toàn cục: **mọi route cần đăng nhập** trừ khi gắn `@Public()`; giới hạn vai trò bằng `@Roles(...)`.
- **Tiền** là số nguyên VND. Tổng tiền **luôn tính trên server** bằng `priceOrder()` (`backend/src/orders/pricing.ts`) từ giá trong bảng `products` + phụ thu size (`SIZE_SURCHARGE`, L = 6.000đ). Schema zod tự bỏ `price` / `total` client gửi lên.
- **Luật đơn:** ≥ 1 món; `qty` là số nguyên 1–50; size S / M / L; món đang bán. Kiểm ở schema zod (API) **và** CHECK trong CSDL.
- Tạo đơn ghi `orders` + `order_items` trong **một** `prisma.$transaction`; `order_items` chụp lại tên món và đơn giá.
- Lỗi API luôn dạng `{ "error": "câu tiếng Việt", "details"?: [...] }`.
- Sửa lỗi nào thì **viết test bắt lỗi đó trước** (test đỏ), rồi mới sửa cho xanh.
- Chi tiết: `.claude/rules/` (tự áp dụng) và `.claude/docs/conventions/README.md`.

## Tài liệu (`.claude/docs/`)

| Thư mục | Đọc khi |
|---|---|
| `requirements/` | Vai trò, use case, luật bán hàng, lỗi thật, câu hỏi chủ quán (`use-case.md`); sơ đồ trong `diagrams/` |
| `architecture/` | Thành phần, luồng tạo đơn, Docker, kiểm thử, CI/CD (`README.md`); bảng và ERD (`database.md`) |
| `api/` | Thêm / sửa endpoint: input, output, mã lỗi, quyền |
| `conventions/` | Quy ước code + test (`README.md`), cài đặt và lệnh (`development.md`), commit (`git.md`) |
| `ui-ux/` | Màn hình Next.js, bố cục; wireframe 9 màn `wireframe-man-hinh.drawio`; màu, chữ, component `design-system.md` |

## Bộ công cụ (`.claude/`)

| Loại | Tên | Dùng khi |
|---|---|---|
| Command | `/kiem-tra` | Typecheck, lint, test (backend + frontend), tóm tắt lỗi |
| Command | `/review [phạm vi]` | Gọi `code-reviewer` + `ui-reviewer` rà thay đổi |
| Command | `/commit [ghi chú]` | Kiểm tra rồi commit theo `conventions/git.md` |
| Command | `/cap-nhat-doc [phạm vi]` | Đối chiếu `.claude/docs/` với code và sửa chỗ lệch |
| Skill | `viet-test`, `thiet-lap-ci` | Viết unit / e2e test; dựng GitHub Actions + chặn deploy khi test đỏ |
| Skill | `tinh-nang`, `sua-loi` | Làm tính năng trọn vẹn / sửa lỗi tận gốc (test trước) |
| Skill | `tao-api`, `thay-doi-csdl` | Thêm endpoint NestJS / đổi bảng bằng Prisma migration |
| Skill | `nestjs*` (trong `backend/.claude/skills/`) | Hướng dẫn chính thức của NestJS 12 |
| Agent | `code-reviewer`, `ui-reviewer` | Review backend + test / review giao diện (chỉ đọc) |
| Rule | `backend`, `frontend`, `kiem-thu`, `nghiep-vu-ban-hang`, `bao-mat`, `cap-nhat-tai-lieu` | Tự áp dụng; một số chỉ áp cho đường dẫn trong `paths` |
| Hook | `session-start`, `protect-files`, `block-dangerous`, `nhac-cap-nhat-docs` | Nạp bối cảnh đầu phiên; chặn sửa `.env`, code sinh tự động, `database/schema.sql`, file backup; chặn lệnh nguy hiểm; sau mỗi lần sửa code nhắc đúng tài liệu cần cập nhật |
| Output style | `giang-vien`, `ngan-gon` | Chọn bằng `/output-style` |
