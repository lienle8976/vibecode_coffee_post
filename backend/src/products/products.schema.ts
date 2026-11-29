import { z } from 'zod';

const PRICE_MESSAGE = 'Giá phải là số nguyên VND từ 0 đến 10.000.000';
const price = z.number({ error: PRICE_MESSAGE }).int(PRICE_MESSAGE).min(0, PRICE_MESSAGE).max(10_000_000, PRICE_MESSAGE);
const name = z.string({ error: 'Vui lòng nhập tên món' }).trim().min(1, 'Vui lòng nhập tên món').max(100, 'Tên món tối đa 100 ký tự');
const category = z
  .string({ error: 'Vui lòng nhập danh mục' })
  .trim()
  .min(1, 'Vui lòng nhập danh mục')
  .max(50, 'Danh mục tối đa 50 ký tự');

export const createProductSchema = z.object({ name, category, price, isActive: z.boolean().default(true) });
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z
  .object({ name, category, price, isActive: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Không có thông tin nào để cập nhật');
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const productIdParamSchema = z.coerce
  .number({ error: 'Mã món không hợp lệ' })
  .int('Mã món không hợp lệ')
  .min(1, 'Mã món không hợp lệ')
  .max(2_147_483_647, 'Mã món không hợp lệ');

export const listProductsQuerySchema = z.object({
  includeInactive: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});
