# API CoffeePOS (NestJS, prefix `/api`)

Backend chạy ở `:4000`; trình duyệt gọi qua frontend `:3000/api/*` (Next.js chuyển tiếp).

## Swagger (OpenAPI)

| | Đường dẫn |
|---|---|
| Swagger UI | http://localhost:3000/api/docs (qua frontend) · http://localhost:4000/api/docs (thẳng backend) |
| Tài liệu JSON | `/api/docs-json` (OpenAPI 3) |

- Sinh tự động từ controller (`backend/src/swagger.ts`): schema body / query / param lấy thẳng từ zod (`@Body({ schema })`), nên luôn khớp luật kiểm tra thật (ví dụ `qty` có `minimum: 1, maximum: 50`, không có `price`).
- Mô tả từng route bằng `@ApiTags`, `@ApiOperation`, `@ApiOkResponse` / `@ApiCreatedResponse`; lỗi và quyền bằng `@ApiError(status, mô tả)`, `@ApiSession([vai trò])` trong `backend/src/common/swagger-responses.ts`.
- Thử trên Swagger UI: gọi `POST /api/auth/login` trước, trình duyệt tự lưu cookie phiên rồi gửi kèm các lệnh sau.
- `backend/test/api/swagger.e2e-spec.ts` kiểm tra tài liệu có đủ route, đúng schema tạo đơn và khai báo cookie phiên.

## Quy ước chung

- JSON vào / ra, UTF-8. Phiên đăng nhập: cookie `coffeepos_session` (httpOnly), đặt bởi `POST /api/auth/login`.
- **Mọi route cần đăng nhập** trừ những route ghi "Công khai".
- Lỗi luôn dạng `{ "error": "câu tiếng Việt" }`; lỗi kiểm tra dữ liệu thêm `"details": [{ "field": "items.0.qty", "message": "..." }]`.
- Mã HTTP: `200` · `201` tạo · `204` không nội dung · `400` dữ liệu sai · `401` chưa đăng nhập / hết phiên · `403` sai vai trò · `404` không tìm thấy · `409` trùng · `503` mất kết nối CSDL · `500` lỗi khác (câu chung).
- Tiền là số nguyên VND. Server **không nhận** `price` / `total` từ client (bị bỏ khi kiểm tra).

## Bảng endpoint

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/health` | Công khai | `{ "status": "ok", "db": "ok" }`; mất CSDL → 503 |
| `GET` | `/api/docs` · `/api/docs-json` | Công khai | Swagger UI · tài liệu OpenAPI JSON |
| `POST` | `/api/auth/login` | Công khai | Body `{ username, password }` → 200 `{ user }` + cookie; sai → 401 |
| `POST` | `/api/auth/logout` | Công khai | Xóa cookie → 204 |
| `GET` | `/api/auth/me` | Đã đăng nhập | `{ user: { id, username, fullName, role } }` |
| `GET` | `/api/products?includeInactive=true` | Đã đăng nhập | `{ products, sizeSurcharge }`; món ngừng bán chỉ trả cho `ADMIN` khi có `includeInactive=true` |
| `POST` | `/api/products` | `ADMIN` | Thêm món `{ name, category, price, isActive? }` → 201; trùng tên → 409 |
| `PATCH` | `/api/products/:id` | `ADMIN` | Sửa một phần `{ name?, category?, price?, isActive? }` → 200; không có → 404 |
| `POST` | `/api/orders` | `CASHIER`, `MANAGER`, `ADMIN` | **Tạo đơn** (chi tiết bên dưới) → 201 |
| `GET` | `/api/orders?status=pending\|done` | `BARISTA`, `MANAGER`, `ADMIN` | Đơn chờ pha (cũ nhất trước) / đã xong, tối đa 100 |
| `GET` | `/api/orders/:code` | Đã đăng nhập | Hóa đơn `CP-000123`; không có → 404 |
| `PATCH` | `/api/orders/:code/done` | `BARISTA`, `MANAGER`, `ADMIN` | Đánh dấu đã pha xong; không còn chờ → 404 |
| `GET` | `/api/test-checklist` | `ADMIN` | UC12: `{ updatedAt, items: [{ no, name, status }], summary: { categories, ok, warn, skip, unknown, total }, markdown }` — đọc `TEST_CHECKLIST.md` mỗi lần gọi (`status`: `ok` / `warn` / `skip` / `unknown`); chưa có file → 404 |

## `POST /api/orders`

**Body**

```json
{
  "items": [
    { "productId": 3, "size": "L", "qty": 2 },
    { "productId": 1, "size": "M", "qty": 1 }
  ],
  "source": "COUNTER",
  "externalCode": "GF-241128-8231"
}
```

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `items` | mảng | Bắt buộc, 1–50 phần tử (L3) |
| `items[].productId` | số nguyên > 0 | Món tồn tại và đang bán |
| `items[].size` | `"S"` / `"M"` / `"L"` | L5 |
| `items[].qty` | số nguyên | 1–50 (L2); `"2"`, `1.5`, `0`, `-1`, `51` → 400 |
| `source` | `"COUNTER"` / `"GRABFOOD"` / `"SHOPEEFOOD"` | Tùy chọn, mặc định `COUNTER` |
| `externalCode` | chuỗi ≤ 50 | Tùy chọn; chỉ lưu khi nguồn là app |
| `price`, `total`, trường khác | — | **Bị bỏ** (L1) |

**201 Created** (cùng dạng với `GET /api/orders/:code`)

```json
{
  "id": 123,
  "code": "CP-000123",
  "source": "COUNTER",
  "externalCode": null,
  "status": "PENDING",
  "total": 111000,
  "createdById": 3,
  "createdAt": "2026-11-28T00:45:12.000Z",
  "completedAt": null,
  "createdBy": { "username": "thungan1", "fullName": "Thu ngân 1" },
  "items": [
    { "id": 1, "orderId": 123, "productId": 3, "productName": "Bạc xỉu", "size": "L", "qty": 2, "unitPrice": 41000, "lineTotal": 82000 },
    { "id": 2, "orderId": 123, "productId": 1, "productName": "Cà phê đen", "size": "M", "qty": 1, "unitPrice": 29000, "lineTotal": 29000 }
  ]
}
```

**Lỗi**

| Mã | Khi nào | `error` |
|---|---|---|
| 400 | `items` thiếu / rỗng / sai kiểu | "Đơn phải có ít nhất một món" |
| 400 | `qty` sai | "Số lượng mỗi món phải là số nguyên từ 1 đến 50" |
| 400 | Size sai | "Size không hợp lệ (chỉ S, M, L)" |
| 400 | Món không tồn tại / ngừng bán | "Món #7 không tồn tại hoặc đã ngừng bán" |
| 401 | Chưa đăng nhập | "Vui lòng đăng nhập" |
| 401 | Cookie hết hạn / giả | "Phiên đăng nhập đã hết, vui lòng đăng nhập lại" |
| 403 | Vai trò `BARISTA` | "Bạn không có quyền thực hiện thao tác này" |

Test: `backend/src/orders/*.spec.ts` (unit), `backend/test/api/orders.e2e-spec.ts`, `backend/test/api/swagger.e2e-spec.ts` (API), ma trận quyền mọi route `backend/test/auth/authorization-matrix.e2e-spec.ts`. Danh sách đầy đủ: `TEST_CHECKLIST.md`.
