import { z } from 'zod';
import { MAX_QTY, MIN_QTY, SIZES } from './pricing.js';

export const ORDER_SOURCES = ['COUNTER', 'GRABFOOD', 'SHOPEEFOOD'] as const;
export const ORDER_STATUSES = ['PENDING', 'DONE'] as const;

const QTY_MESSAGE = `Số lượng mỗi món phải là số nguyên từ ${MIN_QTY} đến ${MAX_QTY}`;

/**
 * Body của POST /api/orders. z.object mặc định BỎ các trường lạ → `price`, `total` trình duyệt gửi lên
 * không bao giờ tới được service (L1). `qty` phải là number nguyên: "2", 1.5, -1, 0, 51 đều bị từ chối (L2).
 */
export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number({ error: 'Mã món không hợp lệ' }).int('Mã món không hợp lệ').positive('Mã món không hợp lệ'),
        size: z.enum(SIZES, { error: 'Size không hợp lệ (chỉ S, M, L)' }),
        qty: z.number({ error: QTY_MESSAGE }).int(QTY_MESSAGE).min(MIN_QTY, QTY_MESSAGE).max(MAX_QTY, QTY_MESSAGE),
      }),
      { error: 'Đơn phải có ít nhất một món' },
    )
    .min(1, 'Đơn phải có ít nhất một món') // L3
    .max(50, 'Một đơn tối đa 50 dòng món'),
  source: z.enum(ORDER_SOURCES, { error: 'Nguồn đơn không hợp lệ' }).default('COUNTER'),
  externalCode: z.string().trim().max(50, 'Mã đơn trên app tối đa 50 ký tự').optional(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const listOrdersQuerySchema = z.object({
  status: z.enum(['pending', 'done'], { error: 'status chỉ nhận pending hoặc done' }).default('pending'),
});

export const orderCodeParamSchema = z
  .string()
  .regex(/^CP-\d{6,}$/, 'Mã hóa đơn không hợp lệ');
