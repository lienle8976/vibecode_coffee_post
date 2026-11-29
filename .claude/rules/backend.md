---
paths:
  - "backend/**"
---

# Rule: Backend (NestJS 12 + Prisma 7)

Chi tiết và ví dụ: `.claude/docs/conventions/README.md`. Hướng dẫn chính thức của Nest 12: `backend/AGENTS.md` và skill `nestjs*` trong `backend/.claude/skills/`.

## ESM và DI

- Dự án là **ESM**: import tương đối kết thúc bằng `.js` (`./orders.service.js`), không có `__dirname`.
- **Không `import type` một class được inject** (service, `JwtService`, `PrismaService`): DI cần kiểu lúc chạy. Ngược lại kiểu thuần trong chữ ký có decorator (`Request`, `Response` của express) phải `import type`.
- Chạy và build bằng Nest CLI / `tsc`. `tsx` chỉ dùng cho script không có DI (`src/seed.ts`).

## Cấu trúc module

- Mỗi tính năng một thư mục `src/<tinh-nang>/`: `*.module.ts`, `*.controller.ts` (chỉ HTTP), `*.service.ts` (nghiệp vụ + truy vấn), `*.schema.ts` (zod). Đăng ký module trong `app.module.ts`.
- Phần tính toán (tiền, mã đơn) là **hàm thuần** (`src/orders/pricing.ts`) không phụ thuộc Nest / Prisma, để unit test.
- Cấu hình đọc từ `process.env` **chỉ** trong `src/config.ts`; code khác import `config`.
- Cấu hình app (prefix `/api`, cookie-parser, pipe kiểm tra) nằm trong `src/setup-app.ts`, dùng chung cho `main.ts` và e2e test.

## Kiểm tra input (zod 4)

- Mọi body / query / param kiểm bằng schema zod qua `@Body({ schema })`, `@Query({ schema })`, `@Param('id', { schema })`; pipe toàn cục ở `src/common/validation.ts`.
- `z.object` mặc định **bỏ trường lạ** → không bao giờ nhận `price`, `total`, `userId`, `role` từ client. Không dùng `.passthrough()` / `.loose()` cho body.
- Số lượng, giá: `z.number().int()` + giới hạn trên / dưới. Không `z.coerce` cho body (để `"2"` bị từ chối); chỉ coerce cho path / query.
- Thông báo lỗi trong schema viết tiếng Việt có dấu.

## Prisma

- Sửa cấu trúc: `prisma/schema.prisma` → `npm run db:migrate -- --name <ten>`; ràng buộc CHECK viết thêm tay vào `migration.sql` vừa sinh (skill `thay-doi-csdl`). **Không sửa** migration đã áp dụng, không `prisma db push`.
- Không sửa `src/generated/` (sinh bằng `npm run db:generate`).
- Luôn `select` / `include` đúng trường cần; **không bao giờ** trả `passwordHash`.
- Ghi từ 2 câu trở lên → `prisma.$transaction(async (tx) => …)`, mọi câu dùng `tx`.
- Đổi trạng thái có điều kiện trạng thái cũ (`updateMany({ where: { code, status: 'PENDING' } })`, `count === 0` → 404 / 409) để chống hai người thao tác cùng lúc.
- Đọc nhiều bản ghi theo danh sách id: một câu `where: { id: { in: ids } }`, không truy vấn trong vòng lặp.

## Lỗi và mã HTTP

- Lỗi có chủ đích: ném `BadRequestException` / `NotFoundException` / `ForbiddenException`… với câu tiếng Việt. `ApiExceptionFilter` đổi mọi lỗi thành `{ "error": "...", "details"?: [...] }`; lỗi Prisma `P2002` → 409, `P2025` → 404; lỗi khác → 500 câu chung, log ở server.
- POST không tạo tài nguyên (đăng nhập…) gắn `@HttpCode(200)`; không trả nội dung → `@HttpCode(204)`.
- Thêm / sửa endpoint → cập nhật `.claude/docs/api/README.md` và thêm test.

## Swagger

- Controller gắn `@ApiTags('<nhóm tiếng Việt>')`; mỗi route có `@ApiOperation({ summary: 'UCxx …' })`, response thành công (`@ApiOkResponse` / `@ApiCreatedResponse` kèm `example`), và mọi mã lỗi có thể trả bằng `@ApiError(status, 'mô tả')`.
- Route cần đăng nhập gắn `@ApiSession()` (có giới hạn vai trò: `@ApiSession(['ADMIN'])`) — khai báo cookie phiên + 401 / 403. Route `@Public()` thì không gắn.
- Schema request **không** khai báo tay: để Swagger đọc từ zod (`@Body({ schema })`). Thêm route mới thì cập nhật danh sách đường dẫn trong `test/api/swagger.e2e-spec.ts` và một dòng vào ma trận quyền `test/auth/authorization-matrix.e2e-spec.ts`.
