# Quy ước code và kiểm thử

Bản tóm tắt bắt buộc ở `.claude/rules/` (`backend.md`, `frontend.md`, `kiem-thu.md`); tài liệu này giải thích và có ví dụ.

| Tài liệu | Nội dung |
|---|---|
| [README.md](README.md) | Đặt tên, mẫu module NestJS, schema zod, lỗi, frontend, kiểm thử |
| [development.md](development.md) | Cài đặt, Docker, lệnh npm, biến môi trường, quy trình với Claude Code |
| [git.md](git.md) | Nhánh, commit message, những gì không được commit |

## Đặt tên

| Đối tượng | Kiểu | Ví dụ |
|---|---|---|
| File | `kebab-case` + hậu tố vai trò | `orders.service.ts`, `orders.schema.ts`, `app-shell.tsx` |
| Class Nest | `PascalCase` + hậu tố | `OrdersService`, `AuthGuard` |
| Hàm, biến | `camelCase` (tiếng Anh) | `priceOrder`, `unitPrice` |
| Hằng | `UPPER_SNAKE_CASE` | `SIZE_SURCHARGE`, `MAX_QTY` |
| Model Prisma / bảng | `PascalCase` số ít / `snake_case` số nhiều | `OrderItem` → `order_items` |
| Route API | `/api/<tài-nguyên số nhiều>` | `/api/orders/:code/done` |
| Route trang | tiếng Anh ngắn | `/checkout`, `/bar`, `/products` |
| Test | backend `<file>.spec.ts` (unit), `test/<hạng-mục>/<tính-năng>.e2e-spec.ts`, `*.perf-spec.ts`; frontend `<file>.test.tsx`; Playwright `e2e/tests/*.spec.ts` | `pricing.spec.ts`, `test/api/orders.e2e-spec.ts`, `checkout/page.test.tsx` |

Comment, thông báo lỗi, tên test, chữ trên giao diện viết tiếng Việt.

## Mẫu module NestJS (ESM)

```ts
// orders.controller.ts — chỉ HTTP
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {} // import thường, KHÔNG import type

  @Post()
  @Roles(...SELLER_ROLES)
  create(@Body({ schema: createOrderSchema }) body: CreateOrderInput, @CurrentUser() user: SessionUser) {
    return this.orders.create(body, user.id);
  }
}
```

```ts
// orders.schema.ts — zod: bỏ trường lạ, không ép kiểu body
export const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.number().int().positive(),
    size: z.enum(SIZES),
    qty: z.number({ error: QTY_MESSAGE }).int(QTY_MESSAGE).min(1, QTY_MESSAGE).max(50, QTY_MESSAGE),
  })).min(1, 'Đơn phải có ít nhất một món'),
});
```

```ts
// pricing.ts — hàm thuần, không Nest / Prisma
export const SIZE_SURCHARGE = Object.freeze({ S: 0, M: 0, L: 6000 });
export const unitPrice = (basePrice: number, size: Size) => basePrice + SIZE_SURCHARGE[size];
```

- Service nhận dữ liệu đã kiểm + `userId` từ phiên; ghi nhiều bảng trong `prisma.$transaction(async (tx) => …)`.
- Lỗi có chủ đích: `throw new BadRequestException('Món #7 không tồn tại hoặc đã ngừng bán')`. `ApiExceptionFilter` lo định dạng `{ error }`.

## Frontend

- Màn sau đăng nhập: `export default function Page() { return <AppShell roles={[...]}>{(user) => <Noi_dung />}</AppShell>; }`.
- Gọi API: `await api<Order>('/orders', { method: 'POST', json: {...} })`; bắt lỗi bằng `errorMessage(e)` rồi hiện `<Alert>`.
- Dùng lớp trong `src/components/ui.tsx`; tiền `money()`, giờ `dateTime()` / `clock()`.
- Route động đọc `useParams()` → bọc `<Suspense>` (đang bật `cacheComponents`).

## Kiểm thử

- **Unit** (`backend/src/**/*.spec.ts`, Vitest): hàm thuần và schema; không CSDL, chạy dưới 1 giây.
  ```ts
  it('L5: size L cộng 6.000đ mỗi ly', () => {
    expect(unitPrice(35000, 'L')).toBe(41000);
  });
  it.each([0, -1, 51, 1.5, '2'])('L2: qty = %s bị từ chối', (qty) => {
    expect(createOrderSchema.safeParse({ items: [{ productId: 1, size: 'M', qty }] }).success).toBe(false);
  });
  ```
- **Backend cần CSDL** (`backend/test/<hạng-mục>/*.e2e-spec.ts`): `createTestApp()` trong `test/helpers.ts` (= `Test.createTestingModule({ imports: [AppModule] })` + `setupApp(...)`) → Supertest; `loginCookie(app, 'thungan1')` lấy cookie rồi gửi kèm. Chọn thư mục theo hạng mục:

  | Thư mục | Đặt test khi kiểm |
  |---|---|
  | `test/api/` | Hợp đồng HTTP của endpoint: mã trạng thái, dạng JSON, câu lỗi |
  | `test/auth/` | Phiên, cookie, token giả; **ma trận quyền** (`authorization-matrix.e2e-spec.ts`, thêm route mới phải thêm dòng) |
  | `test/integration/` | Service + Prisma gọi thẳng (không HTTP): transaction, ghi đồng thời |
  | `test/database/` | Ràng buộc CHECK / UNIQUE / FK, migration khớp schema, seed |
  | `test/security/` | Lộ dữ liệu, injection, mass assignment, XSS, body bất thường, header |
  | `test/perf/` | Tải bằng autocannon, ngưỡng p99 |

- **Frontend** (`frontend/src/**/*.test.tsx`): `mockApi({ 'GET /api/products': { body } })` (`src/test/mock-api.ts`) thay `fetch`; router Next.js giả trong `src/test/router.ts`. Tìm phần tử theo vai trò / nhãn (`getByRole`, `getByLabelText`) như người dùng, không theo class.
- **E2E trình duyệt** (`e2e/tests/`): chỉ những luồng cần đủ trình duyệt + Next + Nest + CSDL; luật chi tiết đã có ở tầng dưới thì không lặp lại.
- Tên test tiếng Việt; test hồi quy lỗi thật bắt đầu bằng `LỖI #n` (`npm run test:regression`); kỳ vọng tiền là số tính tay.
- Viết test **trước** khi sửa lỗi / đổi luật, chứng minh test đỏ trên code cũ. Test không phụ thuộc thứ tự chạy: tự tạo dữ liệu cần dùng, trả lại dữ liệu chung trong `finally`.
