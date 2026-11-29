// Unit test schema sản phẩm (UC11, L1: chỉ ADMIN sửa giá — giá phải hợp lệ) và schema đăng nhập.
import { loginSchema } from '../auth/auth.schema.js';
import { createProductSchema, listProductsQuerySchema, productIdParamSchema, updateProductSchema } from './products.schema.js';

const PRICE_MESSAGE = 'Giá phải là số nguyên VND từ 0 đến 10.000.000';
const firstError = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues[0]?.message;

describe('createProductSchema', () => {
  it('hợp lệ → cắt khoảng trắng, isActive mặc định true', () => {
    expect(createProductSchema.parse({ name: '  Trà sen  ', category: 'Trà', price: 40000 })).toEqual({
      name: 'Trà sen',
      category: 'Trà',
      price: 40000,
      isActive: true,
    });
  });

  it.each([0, 10_000_000])('giá biên %s được chấp nhận', (price) => {
    expect(createProductSchema.safeParse({ name: 'A', category: 'B', price }).success).toBe(true);
  });

  it.each([-1, 10_000_001, 1.5, '40000', null])('giá %s bị từ chối', (price) => {
    expect(firstError(createProductSchema.safeParse({ name: 'A', category: 'B', price }))).toBe(PRICE_MESSAGE);
  });

  it('tên rỗng / chỉ khoảng trắng / dài hơn 100 ký tự bị từ chối', () => {
    expect(firstError(createProductSchema.safeParse({ name: '   ', category: 'B', price: 1 }))).toBe('Vui lòng nhập tên món');
    expect(firstError(createProductSchema.safeParse({ name: 'x'.repeat(101), category: 'B', price: 1 }))).toBe('Tên món tối đa 100 ký tự');
  });
});

describe('updateProductSchema', () => {
  it('sửa một phần: chỉ giá', () => {
    expect(updateProductSchema.parse({ price: 30000 })).toEqual({ price: 30000 });
  });

  it('body rỗng (hoặc chỉ có trường lạ) bị từ chối', () => {
    expect(firstError(updateProductSchema.safeParse({}))).toBe('Không có thông tin nào để cập nhật');
    expect(updateProductSchema.safeParse({ id: 5 }).success).toBe(false);
  });
});

describe('productIdParamSchema / listProductsQuerySchema', () => {
  it('id trên URL là chuỗi số nguyên dương', () => {
    expect(productIdParamSchema.parse('12')).toBe(12);
    for (const bad of ['0', '-1', '1.5', 'abc', '2147483648']) expect(productIdParamSchema.safeParse(bad).success).toBe(false);
  });

  it('includeInactive chỉ nhận "true" / "false", mặc định false', () => {
    expect(listProductsQuerySchema.parse({})).toEqual({ includeInactive: false });
    expect(listProductsQuerySchema.parse({ includeInactive: 'true' })).toEqual({ includeInactive: true });
    expect(listProductsQuerySchema.safeParse({ includeInactive: '1' }).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('thiếu tên / mật khẩu → câu tiếng Việt', () => {
    expect(firstError(loginSchema.safeParse({ password: 'x' }))).toBe('Vui lòng nhập tên đăng nhập');
    expect(firstError(loginSchema.safeParse({ username: 'a', password: '' }))).toBe('Vui lòng nhập mật khẩu');
  });

  it('mật khẩu quá 100 ký tự bị từ chối (chặn gửi chuỗi khổng lồ vào bcrypt)', () => {
    expect(firstError(loginSchema.safeParse({ username: 'a', password: 'x'.repeat(101) }))).toBe('Mật khẩu quá dài');
  });
});
