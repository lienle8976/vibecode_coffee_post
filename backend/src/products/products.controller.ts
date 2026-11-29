import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles, type SessionUser } from '../auth/roles.js';
import { ApiError, ApiSession } from '../common/swagger-responses.js';
import { SIZE_SURCHARGE } from '../orders/pricing.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  updateProductSchema,
  type CreateProductInput,
  type UpdateProductInput,
} from './products.schema.js';
import { ProductsService } from './products.service.js';

const PRODUCT_EXAMPLE = { id: 3, name: 'Bạc xỉu', category: 'Cà phê', price: 35000, isActive: true, updatedAt: '2026-11-28T00:00:00.000Z' };

@ApiTags('Sản phẩm')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: 'Danh sách món + phụ thu size',
    description: 'Món ngừng bán chỉ trả cho `ADMIN` khi `includeInactive=true`. `sizeSurcharge` dùng để giao diện hiển thị; server vẫn tự tính tiền.',
  })
  @ApiOkResponse({ schema: { example: { products: [PRODUCT_EXAMPLE], sizeSurcharge: SIZE_SURCHARGE } } })
  @ApiSession()
  async list(@Query({ schema: listProductsQuerySchema }) query: { includeInactive: boolean }, @CurrentUser() user: SessionUser) {
    const products = await this.products.list(query.includeInactive && user.role === 'ADMIN');
    return { products, sizeSurcharge: SIZE_SURCHARGE };
  }

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'UC11 Thêm món', description: 'Giá là giá size S / M (số nguyên VND); size L tự cộng phụ thu.' })
  @ApiCreatedResponse({ schema: { example: PRODUCT_EXAMPLE } })
  @ApiError(400, 'Dữ liệu không hợp lệ')
  @ApiError(409, 'Tên món đã tồn tại')
  @ApiSession(['ADMIN'])
  create(@Body({ schema: createProductSchema }) body: CreateProductInput) {
    return this.products.create(body);
  }

  @Patch(':id')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'UC11 Sửa giá / tên / ngừng bán',
    description: 'L1: chỉ chủ quán. Giá mới áp dụng cho đơn tạo sau đó; hóa đơn cũ giữ đơn giá đã lưu.',
  })
  @ApiOkResponse({ schema: { example: { ...PRODUCT_EXAMPLE, price: 36000 } } })
  @ApiError(400, 'Dữ liệu không hợp lệ')
  @ApiError(404, 'Không có món này')
  @ApiError(409, 'Tên món đã tồn tại')
  @ApiSession(['ADMIN'])
  update(@Param('id', { schema: productIdParamSchema }) id: number, @Body({ schema: updateProductSchema }) body: UpdateProductInput) {
    return this.products.update(id, body);
  }
}
