import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateProductInput, UpdateProductInput } from './products.schema.js';

const PRODUCT_SELECT = { id: true, name: true, category: true, price: true, isActive: true, updatedAt: true } as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  list(includeInactive: boolean) {
    return this.prisma.product.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ category: 'asc' }, { id: 'asc' }],
      select: PRODUCT_SELECT,
    });
  }

  create(input: CreateProductInput) {
    return this.prisma.product.create({ data: input, select: PRODUCT_SELECT });
  }

  /** Sửa giá / tên / ngừng bán. Đơn cũ không đổi vì order_items đã chụp đơn giá. Id không tồn tại → P2025 → 404. */
  update(id: number, input: UpdateProductInput) {
    return this.prisma.product.update({ where: { id }, data: input, select: PRODUCT_SELECT });
  }
}
