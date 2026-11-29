import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateOrderInput } from './orders.schema.js';
import { orderCode, priceOrder, type PricedProduct } from './pricing.js';

const ORDER_INCLUDE = {
  items: { orderBy: { id: 'asc' } },
  createdBy: { select: { username: true, fullName: true } },
} as const;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  /** UC02: tạo đơn. Giá đọc từ CSDL (L1), luật L2/L3 đã kiểm ở schema, người tạo lấy từ phiên (L4). */
  async create(input: CreateOrderInput, userId: number) {
    const ids = [...new Set(input.items.map((i) => i.productId))];
    const products = await this.prisma.product.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, name: true, price: true },
    });
    const priceTable = new Map<number, PricedProduct>(products.map((p) => [p.id, p]));
    const missing = ids.filter((id) => !priceTable.has(id));
    if (missing.length) throw new BadRequestException(`Món #${missing.join(', #')} không tồn tại hoặc đã ngừng bán`);

    const { lines, total } = priceOrder(input.items, priceTable);

    return this.prisma.$transaction(async (tx) => {
      // Tạo đơn kèm các dòng trong cùng transaction, rồi đặt mã CP-xxxxxx theo id vừa sinh
      const created = await tx.order.create({
        data: {
          code: `TMP-${crypto.randomUUID().slice(0, 12)}`,
          source: input.source,
          externalCode: input.source === 'COUNTER' ? null : (input.externalCode ?? null),
          total,
          createdById: userId,
          items: {
            create: lines.map((l) => ({
              productId: l.productId,
              productName: l.productName,
              size: l.size,
              qty: l.qty,
              unitPrice: l.unitPrice,
              lineTotal: l.lineTotal,
            })),
          },
        },
        select: { id: true },
      });
      return tx.order.update({ where: { id: created.id }, data: { code: orderCode(created.id) }, include: ORDER_INCLUDE });
    });
  }

  /** UC08: hóa đơn theo mã. */
  async findByCode(code: string) {
    const order = await this.prisma.order.findUnique({ where: { code }, include: ORDER_INCLUDE });
    if (!order) throw new NotFoundException(`Không tìm thấy hóa đơn ${code}`);
    return order;
  }

  /** UC10: đơn theo trạng thái cho màn quầy pha (đơn chờ: cũ nhất trước). */
  list(status: 'pending' | 'done') {
    return this.prisma.order.findMany({
      where: { status: status === 'pending' ? 'PENDING' : 'DONE' },
      orderBy: { createdAt: status === 'pending' ? 'asc' : 'desc' },
      take: 100,
      include: ORDER_INCLUDE,
    });
  }

  /** Pha chế bấm "Đã pha xong": chỉ đổi được đơn đang chờ (cập nhật có điều kiện, chống 2 người bấm cùng lúc). */
  async markDone(code: string) {
    const { count } = await this.prisma.order.updateMany({
      where: { code, status: 'PENDING' },
      data: { status: 'DONE', completedAt: new Date() },
    });
    if (count === 0) throw new NotFoundException(`Không có đơn ${code} đang chờ pha`);
    return this.findByCode(code);
  }
}
