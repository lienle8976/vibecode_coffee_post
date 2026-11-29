// Integration test: OrdersService + Prisma + PostgreSQL thật, gọi THẲNG service (không qua HTTP / guard / zod).
// Kiểm tra những thứ chỉ thấy khi có CSDL thật: transaction, ghi đồng thời, ràng buộc làm lớp chặn thứ hai.
import { NotFoundException } from '@nestjs/common';
import { OrdersService } from '../../src/orders/orders.service.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { createTestApp, product, type TestApp } from '../helpers.js';

let app: TestApp;
let prisma: PrismaService;
let orders: OrdersService;
let cashierId: number;
let bacXiu: { id: number; name: string; price: number };

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
  orders = app.get(OrdersService);
  cashierId = (await prisma.user.findUniqueOrThrow({ where: { username: 'thungan1' } })).id;
  bacXiu = await product(prisma, 'Bạc xỉu');
});
afterAll(async () => {
  await app.close();
});

describe('OrdersService + CSDL', () => {
  it('ghi orders + order_items trong một transaction: dòng thứ hai vi phạm CHECK → KHÔNG còn đơn mồ côi', async () => {
    const [ordersBefore, itemsBefore] = await Promise.all([prisma.order.count(), prisma.orderItem.count()]);
    // Bỏ qua zod (gọi thẳng service) với qty = 51: chỉ còn CHECK (qty BETWEEN 1 AND 50) của CSDL chặn
    await expect(
      orders.create(
        {
          items: [
            { productId: bacXiu.id, size: 'M', qty: 1 },
            { productId: bacXiu.id, size: 'L', qty: 51 },
          ],
          source: 'COUNTER',
        },
        cashierId,
      ),
    ).rejects.toThrow(/order_items_qty_check/);
    expect(await prisma.order.count()).toBe(ordersBefore);
    expect(await prisma.orderItem.count()).toBe(itemsBefore);
  });

  it('20 đơn tạo đồng thời (2 quầy giờ cao điểm) → 20 mã CP- khác nhau, mỗi đơn đúng tổng', async () => {
    const created = await Promise.all(
      Array.from({ length: 20 }, (_, i) => orders.create({ items: [{ productId: bacXiu.id, size: 'M', qty: (i % 3) + 1 }], source: 'COUNTER' }, cashierId)),
    );
    expect(new Set(created.map((o) => o.code)).size).toBe(20);
    for (const [i, o] of created.entries()) {
      expect(o.code).toBe(`CP-${String(o.id).padStart(6, '0')}`);
      expect(o.total).toBe(bacXiu.price * ((i % 3) + 1));
    }
  });

  it('2 pha chế bấm "đã pha xong" cùng lúc → đúng 1 lần thành công, lần kia 404', async () => {
    const { code } = await orders.create({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }], source: 'COUNTER' }, cashierId);
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => orders.markDone(code)));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    for (const r of results.filter((x) => x.status === 'rejected')) expect(r.reason).toBeInstanceOf(NotFoundException);
  });

  it('order_items chụp tên món lúc bán: đổi tên món sau đó không làm đổi hóa đơn cũ', async () => {
    const den = await product(prisma, 'Cà phê đen');
    const { code } = await orders.create({ items: [{ productId: den.id, size: 'S', qty: 1 }], source: 'COUNTER' }, cashierId);
    await prisma.product.update({ where: { id: den.id }, data: { name: 'Cà phê đen (đổi tên)' } });
    try {
      expect((await orders.findByCode(code)).items[0]?.productName).toBe('Cà phê đen');
    } finally {
      await prisma.product.update({ where: { id: den.id }, data: { name: 'Cà phê đen' } });
    }
  });

  it('cùng một món hai size trong một đơn → hai dòng, tổng tính tay đúng', async () => {
    const o = await orders.create(
      {
        items: [
          { productId: bacXiu.id, size: 'M', qty: 2 },
          { productId: bacXiu.id, size: 'L', qty: 3 },
        ],
        source: 'COUNTER',
      },
      cashierId,
    );
    expect(o.items).toHaveLength(2);
    expect(o.total).toBe(2 * 35000 + 3 * (35000 + 6000)); // giá mẫu Bạc xỉu = 35.000đ
  });
});
