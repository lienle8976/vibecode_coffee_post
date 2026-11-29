---
name: viet-test
description: Viết unit test và e2e test cho backend NestJS của CoffeePOS bằng Vitest + Supertest (tính tiền, size L, luật đơn 1–50 ly, đơn rỗng, phân quyền 401/403, price giả từ trình duyệt, sửa giá). Dùng khi người dùng yêu cầu viết test, thêm test hồi quy cho lỗi, kiểm tra luật bán hàng, hoặc trước khi sửa một lỗi.
argument-hint: "[đối tượng cần test, VD: pricing | POST /api/orders | lỗi qty âm]"
---

# Viết test CoffeePOS

Đối tượng: **$ARGUMENTS**. Tuân thủ `.claude/rules/kiem-thu.md`. Tham khảo thêm skill chính thức `nestjs-testing` (`backend/.claude/skills/`).

## 1. Chọn loại test

| Loại | Vị trí | Khi nào | Chạy |
|---|---|---|---|
| Unit | `backend/src/**/<file>.spec.ts` (cạnh code) | Hàm thuần (`pricing.ts`), schema zod, guard với mock | `npm test` (không cần CSDL) |
| E2E | `backend/test/<tinh-nang>.e2e-spec.ts` | Endpoint thật: mã HTTP, quyền, dữ liệu lưu | `npm run test:e2e` (cần PostgreSQL) |

Logic tính toán còn nằm trong service → tách ra hàm thuần trước (giữ nguyên hành vi), rồi unit test.

## 2. Unit test (Vitest, ESM)

```ts
import { priceOrder, unitPrice } from './pricing.js';

describe('unitPrice', () => {
  it('L5: size L cộng 6.000đ mỗi ly', () => {
    expect(unitPrice(35000, 'L')).toBe(41000); // số tính tay
  });
});

it.each([0, -1, 51, 1.5, '2'])('L2: qty = %s bị từ chối', (qty) => {
  expect(createOrderSchema.safeParse({ items: [{ productId: 1, size: 'M', qty }] }).success).toBe(false);
});
```

Mock dùng `vi.fn()` (không `jest.fn()`).

## 3. E2E test

Đã có sẵn: `test/test-database.ts` (chốt tên `_test`), `test/global-setup.ts` (tạo DB, migrate, xóa sạch, seed), `vitest.config.e2e.ts`. Hàm dùng chung `test/helpers.ts` (`createTestApp`, `loginCookie`, `loginAll`, `product`). Mẫu trong `test/api/orders.e2e-spec.ts`:

```ts
const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
app = setupApp(moduleRef.createNestApplication()); // cùng cấu hình với main.ts
await app.init();

const res = await request(app.getHttpServer()).post('/api/auth/login').send({ username: 'thungan1', password: '123456' });
const cookie = res.headers['set-cookie'][0].split(';')[0];

await request(app.getHttpServer()).post('/api/orders').set('Cookie', cookie)
  .send({ items: [{ productId, size: 'M', qty: -1 }] }).expect(400);
```

- Lấy id / giá món bằng `prisma.product.findUniqueOrThrow({ where: { name } })`, không gán cứng id.
- Test đổi dữ liệu dùng chung (giá) phải trả lại trong `finally`.

## 4. Bộ ca tối thiểu cho một endpoint ghi

| Nhóm | Ca | Kỳ vọng |
|---|---|---|
| Quyền | Không cookie · cookie giả · sai vai trò | 401 · 401 · 403 |
| Dữ liệu | Thiếu trường · sai kiểu · ngoài giới hạn (biên 0, 1, max, max+1, số lẻ, chuỗi số) | 400 + `error` tiếng Việt |
| Không tin client | Gửi `price` / `total` / `userId` giả | Bị bỏ qua |
| Thành công | Dữ liệu đúng | 201 / 200, dữ liệu lưu đúng trong CSDL |
| Không tồn tại / trùng | id lạ · tên trùng | 404 · 409 |

## 5. Chạy và báo cáo

- `npm test` (nhanh) rồi `npm run test:e2e`. E2E cần CSDL: `docker compose up -d db`; mật khẩu lấy từ `.env` (hoặc đặt `TEST_DATABASE_URL`).
- Test hồi quy của lỗi chưa sửa phải **đỏ**: báo rõ "đỏ đúng ý đồ".
- Báo cáo bảng: test, kết quả, luật / lỗi nó bắt. Cập nhật `.claude/docs/requirements/use-case.md` mục 7 nếu thêm test hồi quy.
