---
paths:
  - "backend/src/orders/**"
  - "backend/src/products/**"
  - "backend/prisma/**"
  - "frontend/src/app/checkout/**"
---

# Rule: Luật bán hàng CoffeePOS

Các luật lấy từ đề bài (`.claude/docs/requirements/use-case.md` mục 6). Muốn đổi thì hỏi người dùng trước, rồi cập nhật tài liệu và test.

| Mã | Luật | Thực hiện trong code |
|---|---|---|
| L1 | Giá bán lấy từ màn Sản phẩm; chỉ admin được sửa | `OrdersService.create` đọc `products.price` trong CSDL; schema zod bỏ `price` / `total` client gửi; `PATCH /api/products/:id` gắn `@Roles('ADMIN')` |
| L2 | Mỗi món 1–50 ly mỗi đơn | `createOrderSchema`: `qty` là `z.number().int().min(1).max(50)`; CSDL: `CHECK (qty BETWEEN 1 AND 50)` |
| L3 | Đơn có ít nhất một món | `items: z.array(...).min(1)` |
| L4 | Chỉ nhân viên đã đăng nhập mới tạo đơn | `AuthGuard` toàn cục + `@Roles(...SELLER_ROLES)` trên `POST /api/orders` |
| L5 | Size L cộng 6.000đ vào giá | `SIZE_SURCHARGE` trong `backend/src/orders/pricing.ts` — **chỗ duy nhất** khai báo phụ thu |

## Tiền

- Tiền là số nguyên VND (`Int`), không số thực.
- `unitPrice = products.price + SIZE_SURCHARGE[size]`; `lineTotal = unitPrice × qty`; `total = Σ lineTotal` — tính bằng `priceOrder()`.
- `order_items` chụp `productName`, `unitPrice`, `lineTotal` lúc bán: admin sửa giá không làm đổi hóa đơn cũ. CSDL kiểm `line_total = unit_price * qty`.

## Đơn hàng

- Món không tồn tại hoặc `isActive = false` → 400, nêu rõ `#id`.
- Mã hóa đơn `CP-` + id đệm 6 chữ số (`orderCode()`), `UNIQUE` trong CSDL.
- `createdById` lấy từ phiên đăng nhập, không lấy từ body.
- Nguồn đơn `COUNTER` / `GRABFOOD` / `SHOPEEFOOD`; đơn app có thể kèm `externalCode`. Mọi nguồn đi qua cùng luật L1–L5.
- Trạng thái `PENDING` (chờ pha) → `DONE` (đã pha xong); chỉ đổi được khi đang `PENDING`.
