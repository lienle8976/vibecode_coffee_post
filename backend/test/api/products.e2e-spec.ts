// API test UC11 Sản phẩm: danh sách + phụ thu, thêm / sửa / ngừng bán, mã lỗi 400 / 404 / 409.
import request from 'supertest';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { createTestApp, loginAll, product, type AccountRole, type TestApp } from '../helpers.js';

let app: TestApp;
let prisma: PrismaService;
let cookies: Record<AccountRole, string>;
const http = () => request(app.getHttpServer());

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
  cookies = await loginAll(app);
});
afterAll(async () => {
  await app.close();
});

describe('GET /api/products', () => {
  it('trả món đang bán + bảng phụ thu size (L = 6.000đ)', async () => {
    const res = await http().get('/api/products').set('Cookie', cookies.CASHIER).expect(200);
    expect(res.body.sizeSurcharge).toEqual({ S: 0, M: 0, L: 6000 });
    expect(res.body.products.length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(res.body.products[0]).sort()).toEqual(['category', 'id', 'isActive', 'name', 'price', 'updatedAt']);
    expect(res.body.products.every((p: { isActive: boolean }) => p.isActive)).toBe(true);
  });

  it('món ngừng bán: chỉ ADMIN thấy khi includeInactive=true; thu ngân không thấy dù gửi cờ', async () => {
    const cold = await product(prisma, 'Cold brew');
    await prisma.product.update({ where: { id: cold.id }, data: { isActive: false } });
    try {
      const names = async (cookie: string) =>
        ((await http().get('/api/products?includeInactive=true').set('Cookie', cookie).expect(200)).body.products as { name: string }[]).map(
          (p) => p.name,
        );
      expect(await names(cookies.ADMIN)).toContain('Cold brew');
      expect(await names(cookies.CASHIER)).not.toContain('Cold brew');
    } finally {
      await prisma.product.update({ where: { id: cold.id }, data: { isActive: true } });
    }
  });

  it('includeInactive sai giá trị → 400', async () => {
    await http().get('/api/products?includeInactive=1').set('Cookie', cookies.ADMIN).expect(400);
  });
});

describe('POST /api/products', () => {
  it('ADMIN thêm món → 201, trả món mới (đã trim)', async () => {
    const res = await http()
      .post('/api/products')
      .set('Cookie', cookies.ADMIN)
      .send({ name: '  Trà sen vàng API ', category: 'Trà', price: 49000 })
      .expect(201);
    expect(res.body).toMatchObject({ id: expect.any(Number), name: 'Trà sen vàng API', category: 'Trà', price: 49000, isActive: true });
  });

  it('trùng tên → 409', async () => {
    const res = await http().post('/api/products').set('Cookie', cookies.ADMIN).send({ name: 'Bạc xỉu', category: 'Cà phê', price: 1 }).expect(409);
    expect(res.body).toEqual({ error: 'Dữ liệu bị trùng (tên đã tồn tại)' });
  });

  it('giá âm → 400 kèm details.field = price', async () => {
    const res = await http().post('/api/products').set('Cookie', cookies.ADMIN).send({ name: 'X', category: 'Y', price: -1 }).expect(400);
    expect(res.body.details[0].field).toBe('price');
  });
});

describe('PATCH /api/products/:id', () => {
  it('id không tồn tại → 404', async () => {
    await http().patch('/api/products/999999').set('Cookie', cookies.ADMIN).send({ price: 1 }).expect(404, { error: 'Không tìm thấy dữ liệu' });
  });

  it('id sai định dạng → 400', async () => {
    await http().patch('/api/products/abc').set('Cookie', cookies.ADMIN).send({ price: 1 }).expect(400);
  });

  it('body rỗng → 400', async () => {
    const den = await product(prisma, 'Cà phê đen');
    await http().patch(`/api/products/${den.id}`).set('Cookie', cookies.ADMIN).send({}).expect(400, {
      error: 'Không có thông tin nào để cập nhật',
      details: [{ field: '', message: 'Không có thông tin nào để cập nhật' }],
    });
  });

  it('ngừng bán món → thu ngân không đặt được món đó nữa (400 nêu #id)', async () => {
    const tra = await product(prisma, 'Trà vải');
    await http().patch(`/api/products/${tra.id}`).set('Cookie', cookies.ADMIN).send({ isActive: false }).expect(200);
    try {
      const res = await http()
        .post('/api/orders')
        .set('Cookie', cookies.CASHIER)
        .send({ items: [{ productId: tra.id, size: 'M', qty: 1 }] })
        .expect(400);
      expect(res.body.error).toBe(`Món #${tra.id} không tồn tại hoặc đã ngừng bán`);
    } finally {
      await prisma.product.update({ where: { id: tra.id }, data: { isActive: true } });
    }
  });
});
