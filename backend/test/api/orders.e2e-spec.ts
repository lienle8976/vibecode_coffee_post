// Integration test cho POST /api/orders: gọi API thật trên database _test (xem test/global-setup.ts).
// Mỗi lỗi thật trong server.js cũ có một test hồi quy tên bắt đầu bằng "LỖI".
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { SAMPLE_PASSWORD } from '../../src/seed-data.js';
import { setupApp } from '../../src/setup-app.js';

let app: INestApplication<App>;
let prisma: PrismaService;
const cookies: Record<string, string> = {};
let bacXiu: { id: number; price: number };
let caPheDen: { id: number; price: number };

async function login(username: string) {
  const res = await request(app.getHttpServer()).post('/api/auth/login').send({ username, password: SAMPLE_PASSWORD }).expect(200);
  const setCookie = res.headers['set-cookie'] as unknown as string[];
  return setCookie[0].split(';')[0];
}
const postOrder = (body: unknown, cookie?: string) => {
  const req = request(app.getHttpServer()).post('/api/orders');
  return (cookie ? req.set('Cookie', cookie) : req).send(body as object);
};

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = setupApp(moduleRef.createNestApplication());
  await app.init();
  prisma = app.get(PrismaService);
  for (const u of ['admin', 'thungan1', 'phache1']) cookies[u] = await login(u);
  bacXiu = await prisma.product.findUniqueOrThrow({ where: { name: 'Bạc xỉu' }, select: { id: true, price: true } });
  caPheDen = await prisma.product.findUniqueOrThrow({ where: { name: 'Cà phê đen' }, select: { id: true, price: true } });
});

afterAll(async () => {
  await app.close();
});

describe('L4 — phân quyền tạo đơn', () => {
  it('LỖI #1: chưa đăng nhập thì POST /api/orders trả 401', async () => {
    const res = await postOrder({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }] }).expect(401);
    expect(res.body).toEqual({ error: 'Vui lòng đăng nhập' });
  });

  it('cookie giả mạo bị từ chối với 401', async () => {
    await postOrder({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }] }, 'coffeepos_session=gia-mao').expect(401);
  });

  it('pha chế không được tạo đơn: 403', async () => {
    await postOrder({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }] }, cookies.phache1).expect(403);
  });
});

describe('L2, L3 — luật đơn', () => {
  it.each([-1, 0, 51, 1.5, '2'])('LỖI #2: qty = %s bị từ chối với 400, không lưu đơn', async (qty) => {
    const before = await prisma.order.count();
    const res = await postOrder({ items: [{ productId: bacXiu.id, size: 'M', qty }] }, cookies.thungan1).expect(400);
    expect(res.body.error).toBe('Số lượng mỗi món phải là số nguyên từ 1 đến 50');
    expect(await prisma.order.count()).toBe(before);
  });

  it('đơn rỗng bị từ chối với 400', async () => {
    const res = await postOrder({ items: [] }, cookies.thungan1).expect(400);
    expect(res.body.error).toBe('Đơn phải có ít nhất một món');
  });

  it('món không tồn tại bị từ chối với 400', async () => {
    const res = await postOrder({ items: [{ productId: 999999, size: 'M', qty: 1 }] }, cookies.thungan1).expect(400);
    expect(res.body.error).toContain('#999999');
  });
});

describe('L1, L5 — tính tiền trên server', () => {
  it('LỖI #3: price / total giả từ trình duyệt bị bỏ qua, tổng theo giá trong CSDL', async () => {
    const res = await postOrder(
      { items: [{ productId: bacXiu.id, size: 'M', qty: 2, price: 1 }], total: 1 },
      cookies.thungan1,
    ).expect(201);
    expect(res.body.total).toBe(2 * bacXiu.price);
  });

  it('size L cộng 6.000đ mỗi ly; lưu orders + order_items với mã CP-', async () => {
    const res = await postOrder(
      {
        items: [
          { productId: bacXiu.id, size: 'L', qty: 2 },
          { productId: caPheDen.id, size: 'M', qty: 1 },
        ],
      },
      cookies.thungan1,
    ).expect(201);
    expect(res.body.code).toMatch(/^CP-\d{6}$/);
    expect(res.body.total).toBe(2 * (bacXiu.price + 6000) + caPheDen.price);
    expect(res.body.createdBy.username).toBe('thungan1');
    const items = await prisma.orderItem.findMany({ where: { order: { code: res.body.code } }, orderBy: { id: 'asc' } });
    expect(items.map((i) => [i.size, i.qty, i.unitPrice])).toEqual([
      ['L', 2, bacXiu.price + 6000],
      ['M', 1, caPheDen.price],
    ]);
  });

  it('admin sửa giá: đơn mới theo giá mới, hóa đơn cũ giữ đơn giá cũ', async () => {
    const old = await postOrder({ items: [{ productId: caPheDen.id, size: 'M', qty: 1 }] }, cookies.thungan1).expect(201);
    await request(app.getHttpServer())
      .patch(`/api/products/${caPheDen.id}`)
      .set('Cookie', cookies.admin)
      .send({ price: caPheDen.price + 1000 })
      .expect(200);
    try {
      const fresh = await postOrder({ items: [{ productId: caPheDen.id, size: 'M', qty: 1 }] }, cookies.thungan1).expect(201);
      expect(fresh.body.total).toBe(caPheDen.price + 1000);
      const receipt = await request(app.getHttpServer()).get(`/api/orders/${old.body.code}`).set('Cookie', cookies.thungan1).expect(200);
      expect(receipt.body.total).toBe(caPheDen.price);
    } finally {
      await prisma.product.update({ where: { id: caPheDen.id }, data: { price: caPheDen.price } });
    }
  });

  it('thu ngân không được sửa giá: 403', async () => {
    await request(app.getHttpServer())
      .patch(`/api/products/${caPheDen.id}`)
      .set('Cookie', cookies.thungan1)
      .send({ price: 1 })
      .expect(403);
  });
});
