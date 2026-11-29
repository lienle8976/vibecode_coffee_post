---
name: tao-api
description: Thêm hoặc sửa một endpoint /api/* trong backend NestJS của CoffeePOS theo đúng mẫu (module/controller/service, schema zod, @Roles, Prisma, mã lỗi, test, tài liệu API) và nối vào frontend Next.js nếu cần. Dùng khi tạo route mới, sửa route, thêm chức năng cần gọi từ giao diện.
argument-hint: "<METHOD /api/duong-dan> <mô tả>"
---

# Thêm / sửa endpoint

Endpoint: **$ARGUMENTS**. Tuân thủ `.claude/rules/backend.md`, `bao-mat.md`, `nghiep-vu-ban-hang.md`. Tham khảo thêm skill chính thức `nestjs-feature` (`backend/.claude/skills/`).

## Các bước

1. **Hợp đồng trước:** thêm dòng vào bảng trong `.claude/docs/api/README.md`: method, đường dẫn, **quyền**, body, response, mã lỗi.
2. **Test trước** (skill `viet-test`): ca thành công, 400 dữ liệu sai, 401 chưa đăng nhập, 403 sai vai trò, 404 nếu có id. Chạy để thấy đỏ.
3. **Schema zod** trong `src/<tinh-nang>/<tinh-nang>.schema.ts`; thông báo tiếng Việt; số nguyên có giới hạn trên / dưới; không coerce body.
4. **Service** (`*.service.ts`): nghiệp vụ + Prisma; tính toán thuần tách ra hàm riêng (như `orders/pricing.ts`); ghi nhiều bảng trong `prisma.$transaction`.
5. **Controller** (`*.controller.ts`):
   ```ts
   @Post()
   @Roles('ADMIN')                                   // bỏ trống = mọi người đã đăng nhập; @Public() = không cần đăng nhập
   create(@Body({ schema: createXSchema }) body: CreateXInput, @CurrentUser() user: SessionUser) {
     return this.service.create(body, user.id);       // người thao tác lấy từ phiên, không từ body
   }
   ```
   POST không tạo tài nguyên → `@HttpCode(200)`; không trả nội dung → `@HttpCode(204)`.
   **Swagger:** `@ApiOperation({ summary })`, `@ApiOkResponse` / `@ApiCreatedResponse` có `example`, `@ApiError(status, mô tả)` cho từng lỗi, `@ApiSession([vai trò])` nếu cần đăng nhập (xem `.claude/rules/backend.md` mục Swagger); thêm đường dẫn mới vào `test/api/swagger.e2e-spec.ts` và một dòng vào ma trận quyền `test/auth/authorization-matrix.e2e-spec.ts`.
6. Module mới → khai báo `controllers` / `providers` và import vào `src/app.module.ts`. Import tương đối kết thúc `.js`; **không** `import type` class được inject.
7. `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`.
8. **Frontend** (nếu có): thêm kiểu vào `frontend/src/lib/types.ts`, gọi bằng `api()`; xử lý đang tải / lỗi theo `.claude/rules/frontend.md`.
9. **Tài liệu:** `api/README.md` (sửa nếu lệch), `architecture/README.md` mục 2–3 nếu thêm module / đổi luồng.

## Tự kiểm

- [ ] Quyền đúng bảng trong `api/README.md`; có test 401 / 403
- [ ] Body kiểm bằng zod; không nhận giá / tổng / user id từ client
- [ ] `select` / `include` không lộ `passwordHash`
- [ ] Lỗi trả `{ error }` tiếng Việt, mã HTTP đúng
- [ ] typecheck, lint, unit, e2e xanh
