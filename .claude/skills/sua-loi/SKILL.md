---
name: sua-loi
description: Sửa một lỗi trong CoffeePOS theo cách test trước (tái hiện bằng test đỏ → tìm nguyên nhân gốc → sửa nhỏ nhất → test xanh). Dùng khi người dùng báo lỗi, dán thông báo lỗi / log Docker, mô tả hành vi sai ở backend NestJS hoặc frontend Next.js.
argument-hint: <mô tả lỗi / thông báo lỗi>
---

Sửa lỗi sau: **$ARGUMENTS**

1. **Tái hiện bằng test:** viết test hồi quy (skill `viet-test`) tên bắt đầu bằng `LỖI #n:` mô tả hành vi đúng. Chạy để thấy **đỏ**. Lỗi chỉ ở giao diện thì ghi rõ các bước tái hiện trên trình duyệt. Lỗi khi chạy Docker: xem `docker compose logs backend` / `frontend`.
2. **Tìm nguyên nhân gốc**, không vá triệu chứng. Nghi phạm thường gặp trong dự án này:
   - Route quên `@Roles(...)` hoặc gắn nhầm `@Public()`
   - Schema zod dùng `z.coerce` / `.passthrough()` cho body → nhận `"2"` hoặc `price` từ client
   - `import type` một class được inject → Nest báo không resolve được dependency lúc khởi động
   - Import tương đối thiếu đuôi `.js` (dự án ESM)
   - Ghi nhiều bảng ngoài `prisma.$transaction`, hoặc trong transaction lại dùng `this.prisma` thay vì `tx`
   - Frontend: đọc `useParams` / `usePathname` ngoài `<Suspense>` (build lỗi khi bật `cacheComponents`); `BACKEND_URL` sai lúc build nên `/api/*` không tới backend
3. **Sửa nhỏ nhất có thể**, đúng `.claude/rules/`. Tìm xem chỗ khác có cùng lỗi không.
4. Chạy lại: unit, e2e (và build frontend nếu sửa frontend). Test hồi quy phải **xanh**, test khác không đỏ thêm.
5. **Tài liệu:** thêm / cập nhật dòng lỗi trong `.claude/docs/requirements/use-case.md` mục 7; sửa `api/README.md` nếu mã lỗi / response thay đổi.
6. Báo cáo: nguyên nhân, cách sửa, test hồi quy, file đã đổi, cách thử lại.
