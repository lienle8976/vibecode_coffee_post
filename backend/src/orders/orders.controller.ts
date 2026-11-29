import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BAR_ROLES, CurrentUser, Roles, SELLER_ROLES, type SessionUser } from '../auth/roles.js';
import { ApiError, ApiSession } from '../common/swagger-responses.js';
import { createOrderSchema, listOrdersQuerySchema, orderCodeParamSchema, type CreateOrderInput } from './orders.schema.js';
import { OrdersService } from './orders.service.js';

const ORDER_EXAMPLE = {
  id: 123,
  code: 'CP-000123',
  source: 'COUNTER',
  externalCode: null,
  status: 'PENDING',
  total: 111000,
  createdById: 3,
  createdAt: '2026-11-28T00:45:12.000Z',
  completedAt: null,
  createdBy: { username: 'thungan1', fullName: 'Thu ngân 1' },
  items: [
    { id: 1, orderId: 123, productId: 3, productName: 'Bạc xỉu', size: 'L', qty: 2, unitPrice: 41000, lineTotal: 82000 },
    { id: 2, orderId: 123, productId: 1, productName: 'Cà phê đen', size: 'M', qty: 1, unitPrice: 29000, lineTotal: 29000 },
  ],
};

@ApiTags('Đơn hàng')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @Roles(...SELLER_ROLES)
  @ApiOperation({
    summary: 'UC02 Thanh toán (tạo đơn)',
    description: [
      'Chỉ gửi `{ productId, size, qty }` cho từng món. Server **tự tính tiền** từ giá trong CSDL + phụ thu size (L +6.000đ);',
      '`price` / `total` gửi lên bị bỏ qua (L1). `qty` là số nguyên 1–50 (L2), đơn có ít nhất 1 món (L3).',
    ].join(' '),
  })
  @ApiCreatedResponse({ description: 'Đơn đã lưu, mã CP-xxxxxx', schema: { example: ORDER_EXAMPLE } })
  @ApiError(400, 'Đơn rỗng, số lượng / size sai, món không tồn tại hoặc ngừng bán')
  @ApiSession(SELLER_ROLES)
  create(@Body({ schema: createOrderSchema }) body: CreateOrderInput, @CurrentUser() user: SessionUser) {
    return this.orders.create(body, user.id);
  }

  @Get()
  @Roles(...BAR_ROLES)
  @ApiOperation({ summary: 'UC10 Hàng đợi quầy pha', description: '`pending`: đơn chờ pha, cũ nhất trước; `done`: đơn đã pha, mới nhất trước. Tối đa 100.' })
  @ApiOkResponse({ schema: { example: [ORDER_EXAMPLE] } })
  @ApiSession(BAR_ROLES)
  list(@Query({ schema: listOrdersQuerySchema }) query: { status: 'pending' | 'done' }) {
    return this.orders.list(query.status);
  }

  @Get(':code')
  @ApiOperation({ summary: 'UC08 Hóa đơn theo mã', description: 'Mọi con số lấy từ `order_items` đã lưu (đơn giá chụp lúc bán).' })
  @ApiOkResponse({ schema: { example: ORDER_EXAMPLE } })
  @ApiError(400, 'Mã hóa đơn sai định dạng (CP-000123)')
  @ApiError(404, 'Không có hóa đơn này')
  @ApiSession()
  findOne(@Param('code', { schema: orderCodeParamSchema }) code: string) {
    return this.orders.findByCode(code);
  }

  @Patch(':code/done')
  @Roles(...BAR_ROLES)
  @ApiOperation({ summary: 'Pha chế: đánh dấu đã pha xong' })
  @ApiOkResponse({ schema: { example: { ...ORDER_EXAMPLE, status: 'DONE', completedAt: '2026-11-28T00:52:40.000Z' } } })
  @ApiError(404, 'Không có đơn này đang chờ pha')
  @ApiSession(BAR_ROLES)
  markDone(@Param('code', { schema: orderCodeParamSchema }) code: string) {
    return this.orders.markDone(code);
  }
}
