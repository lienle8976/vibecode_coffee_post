# Cơ sở dữ liệu (PostgreSQL 17 + Prisma 7)

Nguồn: `backend/prisma/schema.prisma` (mô hình) và `backend/prisma/migrations/*/migration.sql` (SQL thật, gồm ràng buộc CHECK viết tay). Bản ghép đầy đủ để đọc: `database/schema.sql` (sinh bằng `node database/scripts/export-schema.mjs`); báo cáo SQL, sao lưu / phục hồi: [`database/README.md`](../../../database/README.md).

| Database | Dùng cho | Cấu hình |
|---|---|---|
| `coffeepos` | Ứng dụng (Docker hoặc chạy ở máy) | `POSTGRES_*` trong `.env`; backend trong Docker nhận `DATABASE_URL` từ compose |
| `coffeepos_test` | E2E test (`npm run test:e2e`), tự tạo | `TEST_DATABASE_URL`, hoặc tên chính + `_test`; **bắt buộc** kết thúc `_test` |

Tên bảng / cột trong CSDL là `snake_case` (`@@map`, `@map`); trong code TypeScript là `camelCase`.

## ERD

```mermaid
erDiagram
  users ||--o{ orders : "tạo (created_by)"
  orders ||--|{ order_items : "gồm"
  products ||--o{ order_items : "được bán trong"

  users {
    serial id PK
    varchar username UK
    text password_hash
    varchar full_name
    Role role "ADMIN | MANAGER | CASHIER | BARISTA"
    boolean is_active
    timestamptz created_at
  }
  products {
    serial id PK
    varchar name UK
    varchar category
    integer price "VND, size S / M"
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }
  orders {
    serial id PK
    varchar code UK "CP-000123"
    OrderSource source "COUNTER | GRABFOOD | SHOPEEFOOD"
    varchar external_code "mã đơn trên app, có thể NULL"
    OrderStatus status "PENDING | DONE"
    integer total "VND"
    integer created_by FK
    timestamptz created_at
    timestamptz completed_at
  }
  order_items {
    serial id PK
    integer order_id FK
    integer product_id FK
    varchar product_name "chụp lại"
    Size size "S | M | L"
    integer qty "1..50"
    integer unit_price "VND, đã gồm phụ thu"
    integer line_total "unit_price * qty"
  }
```

## Ràng buộc

| Bảng | Ràng buộc | Luật |
|---|---|---|
| `order_items` | `CHECK (qty BETWEEN 1 AND 50)` | L2 |
| `order_items` | `CHECK (unit_price >= 0)`, `CHECK (line_total = unit_price * qty)` | Tiền đúng |
| `order_items.size` | enum `Size` (S, M, L) | L5 |
| `products` | `CHECK (price >= 0)`, `UNIQUE (name)` | L1 |
| `orders` | `CHECK (total >= 0)`, `UNIQUE (code)` | Mã hóa đơn duy nhất |
| `orders.created_by` | `NOT NULL REFERENCES users(id)` | L4: đơn luôn có người tạo |
| `order_items.order_id` | `REFERENCES orders(id) ON DELETE CASCADE` | |
| `order_items.product_id` | `REFERENCES products(id) ON DELETE RESTRICT` | Không xóa món đã bán (dùng `is_active = false`) |

Chỉ mục: `orders(status, created_at)` cho màn quầy pha, `order_items(order_id)`.

## Dữ liệu mẫu (`backend/src/seed-data.ts`)

Chỉ thêm khi bảng `users` trống. 4 tài khoản (mật khẩu `123456`): `admin`, `quanly`, `thungan1`, `phache1`. 8 món: Cà phê đen 29.000, Cà phê sữa 32.000, Bạc xỉu 35.000, Cold brew 45.000, Trà đào cam sả 45.000, Trà vải 45.000, Matcha đá xay 55.000, Cookie đá xay 55.000.
