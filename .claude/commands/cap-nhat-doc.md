---
description: Đối chiếu tài liệu trong .claude/docs/ với code rồi sửa chỗ lệch
argument-hint: "[phạm vi: requirements | architecture | api | conventions | ui-ux | tất cả]"
---

Đối chiếu tài liệu với code hiện tại. Phạm vi: **$ARGUMENTS** (để trống thì làm tất cả).

1. Liệt kê nhanh thực tế trong code:
   - Controller trong `backend/src/**/*.controller.ts`: method, đường dẫn, `@Public()` / `@Roles(...)`
   - Schema zod (`*.schema.ts`), hằng trong `orders/pricing.ts` (phụ thu, giới hạn số lượng)
   - Model, enum, ràng buộc trong `backend/prisma/schema.prisma` và `prisma/migrations/*/migration.sql`
   - Trang trong `frontend/src/app/`, `NAV` trong `frontend/src/lib/format.ts`
   - Test trong `backend/src/**/*.spec.ts`, `backend/test/`; workflow trong `.github/workflows/` (nếu có)
   - Script trong hai `package.json`; biến trong `docker-compose.yml`, `.env.example`, `backend/src/config.ts`
2. So với các file trong `.claude/docs/` (bản đồ ở `.claude/rules/cap-nhat-tai-lieu.md`), `CLAUDE.md` và `.env.example`.
3. Lập bảng chỗ lệch: `Tài liệu | Mục | Đang ghi | Thực tế trong code`.
4. Sửa tài liệu cho khớp code theo quy tắc viết trong `.claude/rules/cap-nhat-tai-lieu.md`. Nếu code **trái với luật bán hàng** (L1–L5) thì **không sửa tài liệu theo code sai** và không tự sửa code; ghi vào mục "Lỗi thật" và báo người dùng.
