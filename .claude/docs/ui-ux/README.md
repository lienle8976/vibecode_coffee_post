# UI / UX

Giao diện là **Next.js 16 (App Router) + Tailwind 4** trong `frontend/`. Quy tắc bắt buộc: `.claude/rules/frontend.md`.

## Wireframe

File: [wireframe-man-hinh.drawio](wireframe-man-hinh.drawio): một file draw.io gồm **10 trang**, mỗi trang là một màn hình. Bên phải mỗi màn có **ghi chú vàng** nêu tác nhân, use case (include / extend), API và luật liên quan. Bám theo [use-case.md](../requirements/use-case.md) và [requirements/diagrams/](../requirements/diagrams/).

**Cách mở:** VS Code cài extension **Draw.io Integration** (`hediet.vscode-drawio`) rồi mở file; hoặc https://app.diagrams.net → *Open Existing Diagram*. Chuyển màn bằng các tab trang ở dưới cùng.

> Wireframe vẽ trước khi có code nên ghi tên trang dạng `.html` (theo bản cũ). Bảng dưới đây là route thật của Next.js.

| Trang wireframe | Màn hình | Route Next.js | File | Use case | Vai trò |
|---|---|---|---|---|---|
| 01 | Đăng nhập | `/login` | `src/app/login/page.tsx` | UC01 | Mọi nhân viên |
| 02 | Bán hàng | `/checkout` | `src/app/checkout/page.tsx` | UC02 + UC03–UC06, UC07 | Thu ngân, Quản lý, Chủ quán |
| 03 | Chọn size và số lượng | hộp thoại `SizeDialog` trên `/checkout` | như trên | UC03, UC07 | như trên |
| 04 | Các trạng thái khung đơn (rỗng, lỗi 400, đang gửi, 401) | `/checkout` | như trên | UC04, UC05 | như trên |
| 05 | Hóa đơn | `/receipt/[code]` | `src/app/receipt/[code]/page.tsx` | UC08 | Mọi nhân viên |
| 06 | Nhận đơn GrabFood / ShopeeFood | `/checkout` (chọn nguồn đơn) | `src/app/checkout/page.tsx` | UC09 | Thu ngân |
| 07 | Màn quầy pha | `/bar` | `src/app/bar/page.tsx` | UC10 | Pha chế, Quản lý, Chủ quán |
| 08 | Quản lý sản phẩm | `/products` | `src/app/products/page.tsx` | UC11 | Chủ quán |
| 09 | Thêm / sửa món | hộp thoại `ProductForm` trên `/products` | như trên | Thêm món, Sửa giá | Chủ quán |
| 10 | Kiểm thử tự động | `/test-checklist` | `src/app/test-checklist/page.tsx` | UC12 | Chủ quán |

`/` chuyển đến màn chính theo vai trò: thu ngân / quản lý → `/checkout`, pha chế → `/bar`, chủ quán → `/products`.

**Đã chốt khi code** (wireframe ghi ❓): đơn app **nhập tay** (chọn nguồn + ô "Mã đơn trên app" lưu vào `orders.external_code`); màn quầy pha **có** nút "Đã pha xong" (trạng thái `PENDING` → `DONE`). Vẫn cần xác nhận với chủ quán: giá trên app có khác giá tại quầy không.

## Người dùng và thiết bị

| Vai trò | Màn chính | Thiết bị / bối cảnh |
|---|---|---|
| Thu ngân | `/checkout`, `/receipt/[code]` | Máy quầy màn cảm ứng, cao điểm 7h–9h, cần nhanh |
| Pha chế | `/bar` | Màn hình ở quầy pha, nhìn từ xa |
| Chủ quán | `/products`, `/test-checklist` | Laptop / điện thoại |

## Các màn

### `/checkout`: bán hàng
- Trái: nút lọc danh mục, ô tìm món, lưới thẻ món (tên, danh mục, giá size S / M). Chạm thẻ → hộp thoại chọn size S / M / L (hiện phụ thu) + số lượng (−/+, 1–50) → **Thêm vào đơn** (gộp nếu trùng món + size).
- Phải (cố định khi cuộn): nguồn đơn Tại quầy / GrabFood / ShopeeFood (+ ô mã đơn app), danh sách dòng (ô số lượng, sai thì viền đỏ, nút Xóa), **Tạm tính** (chỉ tham khảo), nút **THANH TOÁN** (khóa khi đơn rỗng hoặc đang gửi), **Hủy đơn**.
- Thành công → `/receipt/CP-…`; lỗi → `<Alert>` "Không tạo được đơn: …" với câu từ server, giữ nguyên đơn.

### `/receipt/[code]`: hóa đơn
- Khổ 80 mm: tên quán, mã `CP-…`, thời gian, thu ngân, nguồn (+ mã app), bảng món (size, SL, đơn giá, thành tiền), **TỔNG CỘNG** — mọi số lấy từ server.
- Nút **In hóa đơn** (`window.print()`, CSS in ẩn thanh trên và nút) và **Đơn mới**.

### `/bar`: màn quầy pha
- Thẻ đơn chờ (cũ nhất trước): mã, nhãn nguồn màu, giờ tạo, số phút chờ (viền đỏ khi ≥ 10 phút), món chữ to. Nút **Đã pha xong**. Tự làm mới mỗi 5 giây.

### `/products`: sản phẩm (chỉ chủ quán)
- Bảng: #, tên, danh mục, giá S / M, giá L (tự tính), trạng thái, thao tác **Sửa** · **Ngừng bán / Bán lại**. Ô tìm theo tên; dòng thông tin phụ thu size L.
- Hộp thoại thêm / sửa: tên, danh mục (gợi ý từ danh mục có sẵn), giá (hiện giá L tự tính), "Đang bán"; khi sửa có nhắc "Giá mới chỉ áp dụng cho đơn tạo sau khi lưu".

### `/test-checklist`: kiểm thử tự động (chỉ chủ quán)
- Tiêu đề + giờ sửa `TEST_CHECKLIST.md` + nút **Tải lại**. 4 thẻ tóm tắt: số hạng mục, ✅ Đạt, ⚠️ Còn hạn chế, ➖ Không làm; dòng "Tổng: … test".
- **Tình trạng từng hạng mục**: lưới 15 ô (số, tên, nhãn trạng thái bằng chữ + biểu tượng, không chỉ màu).
- Dưới: **Mục lục** (dính khi cuộn, theo các tiêu đề `##`) + toàn văn checklist render từ Markdown (bảng cuộn ngang được bằng bàn phím; HTML trong file không được chèn vào trang; link tới file nội bộ hiện như chữ).
- Người khác chủ quán mở → chuyển về màn của mình; API trả 403.

## Quy ước chung

Chi tiết màu (mã + tỷ lệ tương phản), chữ, component và trạng thái: [design-system.md](design-system.md).

| Việc | Cách làm |
|---|---|
| Màu | Thanh trên `coffee-900`, nút chọn đang bật `coffee-600`, GrabFood `grab` (`#00843d`), ShopeeFood `shopee` (`#c9381b`); nút chính xanh dương, thanh toán xanh lá; chữ phụ `stone-600`. Mọi chữ đạt tương phản WCAG AA ≥ 4.5:1 (kiểm bằng `e2e/tests/a11y.spec.ts`) |
| Nút | `btnPrimary`, `btnSuccess`, `btnOutline` trong `src/components/ui.tsx`, cao ≥ 44px |
| Lỗi / thông báo | `<Alert kind="error" | "warning" | "info">` |
| Hộp thoại | `<Modal>` (bấm nền hoặc × để đóng) |
| Đang tải | `<Loading />` |
| Tiền / giờ | `money()` → `35.000 đ`; `dateTime()`, `clock()` theo giờ Việt Nam |
| Hết phiên (401) | `api()` chuyển về `/login` |
