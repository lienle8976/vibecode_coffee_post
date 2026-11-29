// Unit test pipe kiểm tra dữ liệu: lỗi zod → 400 { error: câu đầu, details: [{ field, message }] }.
import { BadRequestException } from '@nestjs/common';
import { createOrderSchema } from '../orders/orders.schema.js';
import { createValidationPipe, toValidationDetails } from './validation.js';

const pipe = createValidationPipe();
const body = (value: unknown) => pipe.transform(value, { type: 'body', schema: createOrderSchema } as never);

describe('toValidationDetails', () => {
  it('ghép đường dẫn (kể cả dạng { key }) bằng dấu chấm', () => {
    expect(
      toValidationDetails([
        { message: 'a', path: ['items', 0, 'qty'] },
        { message: 'b', path: [{ key: 'source' }] },
        { message: 'c' },
      ]),
    ).toEqual([
      { field: 'items.0.qty', message: 'a' },
      { field: 'source', message: 'b' },
      { field: '', message: 'c' },
    ]);
  });
});

describe('createValidationPipe', () => {
  it('dữ liệu hợp lệ → trả giá trị đã qua schema (bỏ trường lạ, điền mặc định)', async () => {
    await expect(body({ items: [{ productId: 1, size: 'M', qty: 2, price: 1 }] })).resolves.toEqual({
      items: [{ productId: 1, size: 'M', qty: 2 }],
      source: 'COUNTER',
    });
  });

  it('dữ liệu sai → BadRequestException với error = câu đầu tiên và details có field', async () => {
    const err: unknown = await body({ items: [{ productId: 1, size: 'XL', qty: 0 }] }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BadRequestException);
    const res = (err as BadRequestException).getResponse() as { error: string; details: { field: string; message: string }[] };
    expect(res.error).toBe(res.details[0]?.message ?? '');
    expect(res.details.map((d) => d.field).sort()).toEqual(['items.0.qty', 'items.0.size']);
  });

  it('không có schema (tham số @CurrentUser…) → bỏ qua, trả nguyên giá trị', async () => {
    const value = { anything: true };
    await expect(pipe.transform(value, { type: 'custom' } as never)).resolves.toBe(value);
  });
});
