# Yêu cầu: CoffeePOS (bán hàng)

Nguồn: Bài tập 1, buổi 7–8 *Kiểm thử và CI/CD trên CoffeePOS*. Sơ đồ use case:

| File | Nội dung |
|---|---|
| [diagrams/01-tong-quan.puml](diagrams/01-tong-quan.puml) | Tổng quan: tác nhân và các use case chính, luật ghi dưới tên use case |
| [diagrams/02-ban-hang.puml](diagrams/02-ban-hang.puml) | Chi tiết UC02 Thanh toán: include / extend, luật L1–L5 ghi dưới tên use case, size L |

Quy trình kiểm thử và CI/CD (trả lời câu hỏi của chủ quán) mô tả ở `.claude/docs/architecture/README.md` mục 6–7.

Phạm vi bài: **màn bán hàng và API tạo đơn**, nơi tiền đi qua nhiều nhất và hiện chưa có test tự động.

## 1. Quy mô

- Khoảng 150 đơn / ngày, cao điểm 7h–9h sáng.
- Hai quầy thu ngân; có đơn từ GrabFood, ShopeeFood.
- Nhân sự: 1 chủ quán, 1 quản lý, 3 thu ngân, 3 pha chế.

## 2. Hệ thống

| | Bản cũ theo đề (`coffee-pos-node`) | Bản trong repo này |
|---|---|---|
| Server | Node.js 22 + PostgreSQL, `server.js` | NestJS 12 + Prisma 7 (`backend/`) |
| Giao diện | HTML + Bootstrap: `checkout.html`, `receipt.html` | Next.js 16 (`frontend/`): `/checkout`, `/receipt/[code]`, `/bar`, `/products`, `/login` |
| CSDL | PostgreSQL | PostgreSQL 17 (Docker) |
| Triển khai | Vercel qua `api/index.js` | Docker Compose; `GET /api/health` |

Bản trong repo viết lại theo đúng luật L1–L5 và có test hồi quy cho từng lỗi thật của bản cũ (mục 7).

## 3. Vai trò

| Vai trò | Được làm |
|---|---|
| Thu ngân | Chọn món, size, số lượng; thanh toán; in hóa đơn |
| Pha chế | Nhận đơn ở màn quầy pha |
| Chủ quán (admin) | Sửa giá, thêm món; xem tình trạng kiểm thử tự động (UC12) |
| Quản lý | ❓ Đề chưa nêu; sơ đồ đang giả định có quyền như Thu ngân |

Mọi vai trò phải **đăng nhập** mới dùng được hệ thống.

## 4. Use case

| Mã | Use case | Vai trò | Quan hệ |
|---|---|---|---|
| UC01 | Đăng nhập | Mọi nhân viên | |
| UC02 | Thanh toán (tạo đơn) | Thu ngân | include UC03, UC04, UC05, UC06 |
| UC03 | Chọn món, size, số lượng | Thu ngân | |
| UC04 | Kiểm tra đăng nhập (`authorize`) | Hệ thống | |
| UC05 | Kiểm tra luật đơn | Hệ thống | |
| UC06 | Tính tổng tiền trên server | Hệ thống | |
| UC07 | Cộng phụ thu size L (+6.000đ) | Hệ thống | extend UC06 khi size = L |
| UC08 | In hóa đơn mã `CP-…` | Thu ngân | extend UC02 khi tạo đơn thành công |
| UC09 | Nhận đơn GrabFood / ShopeeFood | Thu ngân, app giao hàng | include UC02 ❓ nhập tay hay tích hợp tự động |
| UC10 | Nhận đơn ở màn quầy pha | Pha chế | |
| UC11 | Quản lý sản phẩm (thêm món, sửa giá) | Chủ quán | include UC04 |
| UC12 | Xem tình trạng kiểm thử tự động (`TEST_CHECKLIST.md`: 15 hạng mục, kết quả, rủi ro còn lại) | Chủ quán | Trả lời câu hỏi "có chặn được code lỗi không"; chứa rủi ro bảo mật nên chỉ admin |

## 5. Luồng một lượt bán

1. `/checkout` (bản cũ: `checkout.html`): thu ngân chọn món, số lượng, size.
2. Bấm **Thanh toán** → `POST /api/orders`.
3. Server tính tổng tiền, lưu `orders` và `order_items`.
4. `/receipt/CP-…` (bản cũ: `receipt.html`) in hóa đơn mã `CP-…`.

## 6. Luật bán hàng

| Mã | Luật |
|---|---|
| L1 | Giá bán lấy từ màn Sản phẩm; chỉ admin được sửa |
| L2 | Mỗi món 1–50 ly mỗi đơn |
| L3 | Đơn phải có ít nhất một món |
| L4 | Chỉ nhân viên đã đăng nhập mới tạo được đơn |
| L5 | *(thay đổi giữa chừng)* Size L cộng 6.000đ vào giá; test cũ phải chỉ ra chỗ cần sửa |

## 7. Lỗi thật trong `server.js` của bản cũ

| # | Lỗi | Vi phạm | Cách bản mới chặn | Test hồi quy | Trạng thái |
|---|---|---|---|---|---|
| 1 | `POST /api/orders` không gọi `authorize()` | L4 | `AuthGuard` toàn cục: mọi route cần đăng nhập trừ `@Public()` | `test/api/orders.e2e-spec.ts` › "LỖI #1: chưa đăng nhập…" | ✅ Có test |
| 2 | `qty` âm vẫn trả `201` (integration test buổi 6 đã bắt được) | L2 | `createOrderSchema` (zod) + CHECK `qty BETWEEN 1 AND 50` | `orders.schema.spec.ts` › "L2: qty = …"; `test/api/orders.e2e-spec.ts` › "LỖI #2: qty = …" (-1, 0, 51, 1.5, "2") | ✅ Có test |
| 3 | Tổng tiền lấy `price` do trình duyệt gửi lên | L1 | zod bỏ trường lạ; `priceOrder()` dùng giá trong CSDL | `orders.schema.spec.ts` › "L1: price / total…"; `test/api/orders.e2e-spec.ts` › "LỖI #3: price / total giả…" | ✅ Có test |
| 4 | API trả header `X-Powered-By: Express` (lộ công nghệ server; security test phát hiện) | Bảo mật | `setupApp()` tắt `x-powered-by`; Next.js `poweredByHeader: false` | `test/security/security.e2e-spec.ts` › "LỖI #4: không gửi header X-Powered-By" | ✅ Đã sửa, có test |

Lỗi mới phát hiện: thêm một dòng, viết test hồi quy tên `LỖI #n` trước khi sửa, sửa xong ghi tên test và trạng thái.

## 8. Câu hỏi của chủ quán

| Câu hỏi | Hướng trả lời |
|---|---|
| "Sửa giá xong làm sao biết không tính sai?" | `pricing.spec.ts` › "L1 — sửa giá xong…" (unit), `test/api/orders.e2e-spec.ts` › "admin sửa giá: đơn mới theo giá mới, hóa đơn cũ giữ đơn giá cũ" (gọi API thật) |
| "Có cách nào chặn code lỗi trước khi lên máy bán hàng không?" | `.github/workflows/ci.yml` chạy mỗi Pull Request: static analysis, unit, component, API, phân quyền, CSDL, bảo mật, hiệu năng, E2E trình duyệt, accessibility, smoke (danh sách: `TEST_CHECKLIST.md`); một bước đỏ là PR đỏ → bật "Require status checks" cho nhánh `main` để chặn merge. Chưa có deploy tự động |
