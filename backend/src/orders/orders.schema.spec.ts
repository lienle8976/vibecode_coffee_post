import { createOrderSchema } from './orders.schema.js';

const item = (over: Record<string, unknown> = {}) => ({ productId: 1, size: 'M', qty: 1, ...over });
const firstError = (body: unknown) => createOrderSchema.safeParse(body).error?.issues[0]?.message;

describe('createOrderSchema — luật đơn hàng', () => {
  it('đơn hợp lệ: nguồn mặc định là tại quầy', () => {
    const r = createOrderSchema.parse({ items: [item()] });
    expect(r).toEqual({ items: [item()], source: 'COUNTER' });
  });

  it('L1: price / total trình duyệt gửi lên bị bỏ, không tới được service', () => {
    const r = createOrderSchema.parse({ items: [item({ price: 1 })], total: 1 });
    expect(r.items[0]).not.toHaveProperty('price');
    expect(r).not.toHaveProperty('total');
  });

  it.each([1, 50])('L2: qty = %s (biên hợp lệ) được nhận', (qty) => {
    expect(createOrderSchema.safeParse({ items: [item({ qty })] }).success).toBe(true);
  });

  it.each([0, -1, 51, 1.5, '2', null])('L2: qty = %s bị từ chối', (qty) => {
    expect(firstError({ items: [item({ qty })] })).toBe('Số lượng mỗi món phải là số nguyên từ 1 đến 50');
  });

  it.each([{ items: [] }, {}, { items: 'abc' }])('L3: đơn rỗng / sai kiểu bị từ chối (%j)', (body) => {
    expect(firstError(body)).toBe('Đơn phải có ít nhất một món');
  });

  it('L5: size ngoài S / M / L bị từ chối', () => {
    expect(firstError({ items: [item({ size: 'XL' })] })).toBe('Size không hợp lệ (chỉ S, M, L)');
  });

  it('mã món phải là số nguyên dương', () => {
    expect(firstError({ items: [item({ productId: -3 })] })).toBe('Mã món không hợp lệ');
  });

  it('nguồn đơn chỉ nhận COUNTER / GRABFOOD / SHOPEEFOOD', () => {
    expect(createOrderSchema.safeParse({ items: [item()], source: 'GRABFOOD', externalCode: 'GF-1' }).success).toBe(true);
    expect(firstError({ items: [item()], source: 'BAEMIN' })).toBe('Nguồn đơn không hợp lệ');
  });
});
