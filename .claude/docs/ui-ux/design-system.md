# Design system CoffeePOS

Màu, chữ, khoảng cách và component dùng chung cho mọi màn. Bố cục từng màn: [README.md](README.md). Wireframe: [wireframe-man-hinh.drawio](wireframe-man-hinh.drawio).

Nguồn trong code:
- `frontend/src/app/globals.css`: biến `@theme` của Tailwind 4 và CSS in ấn.
- `frontend/src/components/ui.tsx`: lớp nút / ô nhập, `Alert`, `Modal`, `Loading`.

Sửa ở đó thì cập nhật file này.

## 1. Nguyên tắc

| Nguyên tắc | Vì sao |
|---|---|
| **Chạm được nhanh**: vùng bấm ≥ 44 × 44 px, thao tác chính ≤ 3 lần chạm | Máy thu ngân là màn cảm ứng, cao điểm 7h–9h |
| **Đọc được từ xa**: món ở màn quầy pha chữ `text-lg`, đậm | Pha chế nhìn màn hình từ quầy pha |
| **Tiền luôn rõ ràng**: hiển thị bằng `money()` (`35.000 đ`), tổng đậm và lớn | Tránh nhầm số 0 |
| **Không dựa vào màu một mình**: màu luôn đi kèm chữ (nhãn "GrabFood", "chờ 15 phút") | Người khó phân biệt màu |
| **Tương phản WCAG 2.1 AA**: chữ ≥ 4.5:1, chữ lớn / biểu tượng ≥ 3:1 | Kiểm tự động bằng `e2e/tests/a11y.spec.ts` (axe) |

## 2. Màu

Khai báo trong `@theme` (`globals.css`), dùng như lớp Tailwind thường: `bg-coffee-600`, `text-grab`…

| Token | Mã | Dùng cho | Tương phản với chữ trắng |
|---|---|---|---|
| `coffee-900` | `#3e2723` | Thanh trên cùng | 13.82:1 |
| `coffee-700` | `#5d4037` | Hover nút trên thanh trên | 9.32:1 |
| `coffee-600` | `#6d4c41` | Nút / tab đang chọn (danh mục, size, nguồn "Tại quầy"), giá trên thẻ món | 7.61:1 |
| `coffee-100` | `#efebe9` | Vòng focus của ô nhập | — |
| `grab` | `#00843d` | Nhãn / nút nguồn GrabFood (màu gốc `#00b14f` chỉ đạt 2.84:1) | 4.81:1 |
| `shopee` | `#c9381b` | Nhãn / nút nguồn ShopeeFood (màu gốc `#ee4d2d` chỉ đạt 3.66:1) | 5.17:1 |

Màu có sẵn của Tailwind:

| Vai trò | Lớp | Ghi chú |
|---|---|---|
| Nền trang | `bg-stone-100` | Đặt ở `body` |
| Bề mặt (thẻ, bảng, hộp thoại) | `bg-white`, viền `border-stone-200` | Khung đơn: `bg-stone-50` |
| Chữ chính | `text-stone-900` | |
| Chữ phụ (ghi chú, giờ, danh mục) | `text-stone-600` | **Không** dùng `stone-500` / `stone-400` trên nền `stone-100` (4.40:1, dưới chuẩn) |
| Hành động chính | `bg-blue-600` (hover `blue-700`) | Đăng nhập, Thêm vào đơn, Lưu |
| Thanh toán / thành công | `bg-green-700` (hover `green-800`), chữ "Đang bán" `text-green-700` | |
| Lỗi | Nền `red-50`, viền `red-200`, chữ `red-800`; ô sai `border-red-600`; đơn chờ ≥ 10 phút viền `border-red-600` dày 3px | |
| Cảnh báo / thông tin | `amber-*` / `cyan-*` (`Alert kind="warning" | "info"`) | |

## 3. Chữ

| Mức | Lớp | Dùng |
|---|---|---|
| Font | `--font-sans`: Segoe UI, Roboto, Helvetica Neue, Arial | Font hệ thống, không tải font ngoài (máy quầy có thể mất mạng) |
| Tiêu đề trang | `text-2xl font-bold` | "Sản phẩm", "Đơn chờ pha (3)" |
| Tiêu đề hộp thoại / khung | `text-xl font-bold`, `text-lg font-bold` | Tên món trong hộp thoại, "Đơn hiện tại" |
| Nội dung | `text-base` (mặc định), bảng `text-sm` | |
| Ghi chú | `text-xs` / `text-sm` + `text-stone-600`, có thể `italic` | "Chỉ để tham khảo — tổng chính thức do máy chủ tính" |
| Số tiền nổi bật | `text-xl font-bold` (tạm tính), `text-lg font-bold` (tổng hóa đơn) | |
| Hóa đơn | `font-mono text-sm` | Giống giấy in nhiệt |

## 4. Khoảng cách, bo góc, đổ bóng

- Khoảng cách theo thang Tailwind: trong thẻ `p-3` / `p-4`, giữa các khối `gap-3` / `gap-5`, lề trang `p-5` / `p-6`.
- Bo góc: nút / ô nhập `rounded-lg`, thẻ / khung / hộp thoại `rounded-xl`, chip lọc / nhãn nguồn `rounded-full`.
- Đổ bóng nhẹ `shadow-sm` cho thẻ; `shadow-xl` cho hộp thoại.
- Màn bán hàng ≥ `lg`: lưới món + khung đơn rộng 400px (`lg:grid-cols-[1fr_400px]`), khung đơn dính khi cuộn.

## 5. Component (`src/components/ui.tsx`)

| Component | Cách dùng | Quy tắc |
|---|---|---|
| `btn` (gốc) | `min-h-11 rounded-lg px-4 font-medium`, `disabled:opacity-50 cursor-not-allowed` | Cao ≥ 44px. Nút gửi phải `disabled` khi đang gửi và đổi chữ ("⟳ Đang thanh toán…") |
| `btnPrimary` · `btnSuccess` · `btnOutline` · `btnCoffee` | Hành động chính · thanh toán · phụ (Hủy, Đơn mới) · theo màu quán | Mỗi khu vực chỉ **một** nút chính |
| `input` | `min-h-11 rounded-lg border-stone-300`, focus `border-coffee-600 ring-coffee-100` | Luôn có `<label>` hoặc `aria-label`. Số lượng: `type="number" min=1 max=50 step=1` |
| `Alert` | `<Alert>` lỗi (`role="alert"`), `kind="warning" | "info"` (`role="status"`) | Đặt gần nơi thao tác; nội dung là câu `error` của server. Không dùng `alert()` / `confirm()` |
| `Modal` | `<Modal title onClose>` | `role="dialog" aria-modal="true"`, có tên; đóng bằng nút × (`aria-label="Đóng"`) hoặc bấm nền tối |
| `Loading` | `<Loading text?>` | Mọi màn có trạng thái đang tải |
| Thẻ món | `button` trắng `rounded-xl min-h-28`: tên đậm, danh mục chữ phụ, giá `text-lg font-bold text-coffee-600` | Cả thẻ là một nút |
| Nhãn nguồn đơn | `rounded-full px-3 text-xs font-semibold text-white` + `SOURCE_COLOR` (`coffee-600`, `grab`, `shopee`) | Luôn có chữ tên nguồn |

## 6. Trạng thái

| Trạng thái | Cách hiện |
|---|---|
| Đang tải | `<Loading />` |
| Trống | Khung viền đứt `border-dashed border-stone-300`, chữ phụ ở giữa ("Chưa có món nào.", "Chưa có đơn nào chờ pha.") |
| Lỗi | `<Alert>` với câu server trả về; giữ nguyên dữ liệu người dùng đã nhập |
| Đang gửi | Nút `disabled` + đổi chữ |
| Dữ liệu sai | Ô viền đỏ `border-2 border-red-600 text-red-700`; thành tiền dòng hiện "—" |
| Cảnh báo thời gian | Thẻ đơn chờ ≥ 10 phút: viền đỏ 3px + chữ "chờ N phút" đỏ đậm |

## 7. In hóa đơn

- Khổ giấy 80 mm (`@page { size: 80mm auto; margin: 4mm }`); phần có lớp `no-print` (thanh trên, nút) bị ẩn khi in; nền trắng.
- Biểu tượng: dùng emoji (☕ 🖨 🔍) thay thư viện icon; nút chỉ có biểu tượng phải có `aria-label`.
