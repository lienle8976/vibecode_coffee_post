---
name: thay-doi-csdl
description: Thêm hoặc sửa bảng, cột, enum, ràng buộc, chỉ mục, dữ liệu mẫu PostgreSQL của CoffeePOS bằng Prisma 7 (schema.prisma + migration, CHECK viết tay), cập nhật database.md + ERD. Dùng khi tính năng cần lưu dữ liệu mới hoặc đổi cấu trúc bảng.
argument-hint: "<mô tả thay đổi, VD: thêm cột note cho order_items>"
---

# Thay đổi cơ sở dữ liệu (Prisma 7 + PostgreSQL)

Thay đổi: **$ARGUMENTS**

## Quy ước

- Model `PascalCase` số ít, trường `camelCase`; tên trong CSDL `snake_case` bằng `@@map("order_items")`, `@map("unit_price")`.
- Tiền: `Int` (VND). Thời gian: `DateTime @db.Timestamptz(3)`. Chuỗi có giới hạn: `@db.VarChar(n)`.
- Trạng thái / loại cố định: `enum` của Prisma.
- Luật dữ liệu thêm **CHECK** làm lớp chặn thứ hai (Prisma không khai báo được → viết tay vào `migration.sql`).
- Không xóa cứng dữ liệu đã có giao dịch: dùng `isActive = false`.

## Các bước

1. CSDL phải đang chạy: `docker compose up -d db`.
2. Sửa `backend/prisma/schema.prisma`.
3. Sinh migration **không áp dụng ngay**: `npx prisma migrate dev --create-only --name <ten_ngan>`.
4. Mở `prisma/migrations/<thời gian>_<ten>/migration.sql`, thêm CHECK / dữ liệu chuyển đổi nếu cần. Thêm cột `NOT NULL` vào bảng đã có dữ liệu → phải có `DEFAULT` hoặc bước cập nhật dữ liệu cũ.
5. Áp dụng: `npm run db:migrate` (đồng thời sinh lại Prisma Client). **Không** sửa migration đã áp dụng, không `prisma db push`, không `migrate reset` trên dữ liệu thật khi chưa hỏi người dùng.
6. Cập nhật `src/seed-data.ts` nếu cần dữ liệu mẫu; sửa service / schema zod / kiểu frontend bị ảnh hưởng.
7. `npm run typecheck` → `npm test` → `npm run test:e2e` (global-setup tự migrate database `_test`).
8. Trong Docker, migration tự chạy khi backend khởi động (`docker-entrypoint.sh`): `docker compose up -d --build`.
9. Cập nhật `.claude/docs/architecture/database.md` (ERD mermaid + bảng ràng buộc) và `api/README.md` nếu response đổi.
10. Sinh lại `database/schema.sql`: `node database/scripts/export-schema.mjs`; đổi tên bảng / cột thì sửa các báo cáo trong `database/queries/`. Test `npm run test:db` (gồm `sql-files.e2e-spec.ts`) phải xanh.
