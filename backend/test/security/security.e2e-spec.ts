// Security test trên app thật: lộ dữ liệu nhạy cảm, SQL injection, gán trường trái phép (mass assignment),
// XSS lưu trữ, body quá lớn / sai định dạng, header lộ công nghệ.
import request from 'supertest';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { createTestApp, loginAll, product, type AccountRole, type TestApp } from '../helpers.js';

let app: TestApp;
let prisma: PrismaService;
let cookies: Record<AccountRole, string>;
let bacXiu: { id: number; price: number };
const http = () => request(app.getHttpServer());

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
  cookies = await loginAll(app);
  bacXiu = await product(prisma, 'Bạc xỉu');
});
afterAll(async () => {
  await app.close();
});

describe('Không lộ dữ liệu nhạy cảm', () => {
  it('không response nào chứa mã băm mật khẩu', async () => {
    const { body: order } = await http()
      .post('/api/orders')
      .set('Cookie', cookies.CASHIER)
      .send({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }] })
      .expect(201);
    const paths = ['/api/auth/me', '/api/products?includeInactive=true', '/api/orders', '/api/orders?status=done', `/api/orders/${order.code}`];
    for (const path of paths) {
      const res = await http().get(path).set('Cookie', cookies.ADMIN).expect(200);
      expect(res.text, path).not.toMatch(/password|\$2[aby]\$/i);
    }
    expect(JSON.stringify(order)).not.toMatch(/password/i);
  });

  it('LỖI #4: không gửi header X-Powered-By (không lộ Express)', async () => {
    const res = await http().get('/api/health').expect(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('SQL injection', () => {
  it.each(["' OR '1'='1", "admin'--", 'admin"; DROP TABLE users; --'])('username %s → 401 bình thường, bảng users còn nguyên', async (username) => {
    await http().post('/api/auth/login').send({ username, password: "' OR '1'='1" }).expect(401);
    expect(await prisma.user.count()).toBe(4);
  });

  it('tên món chứa câu SQL được lưu như chữ thường', async () => {
    const name = "Trà'); DELETE FROM products; --";
    const res = await http().post('/api/products').set('Cookie', cookies.ADMIN).send({ name, category: 'Trà', price: 1000 }).expect(201);
    try {
      expect(res.body.name).toBe(name);
      expect(await prisma.product.count()).toBeGreaterThanOrEqual(9);
    } finally {
      await prisma.product.delete({ where: { id: res.body.id } });
    }
  });
});

describe('Gán trường trái phép (mass assignment)', () => {
  it('POST /api/orders: createdById, status, code, total, unitPrice do client gửi đều bị bỏ', async () => {
    const adminId = (await prisma.user.findUniqueOrThrow({ where: { username: 'admin' } })).id;
    const res = await http()
      .post('/api/orders')
      .set('Cookie', cookies.CASHIER)
      .send({
        items: [{ productId: bacXiu.id, size: 'M', qty: 1, unitPrice: 0, lineTotal: 0 }],
        createdById: adminId,
        status: 'DONE',
        code: 'CP-000001',
        total: 0,
        id: 1,
      })
      .expect(201);
    expect(res.body).toMatchObject({ status: 'PENDING', total: bacXiu.price, createdBy: { username: 'thungan1' } });
    expect(res.body.code).not.toBe('CP-000001');
    expect(res.body.items[0].unitPrice).toBe(bacXiu.price);
  });

  it('PATCH /api/products/:id: không đổi được id / createdAt', async () => {
    const res = await http()
      .patch(`/api/products/${bacXiu.id}`)
      .set('Cookie', cookies.ADMIN)
      .send({ id: 999, createdAt: '2000-01-01', price: bacXiu.price })
      .expect(200);
    expect(res.body.id).toBe(bacXiu.id);
  });
});

describe('XSS lưu trữ', () => {
  it('tên món chứa <script> được trả nguyên văn trong JSON (Content-Type application/json, không phải HTML)', async () => {
    const name = '<img src=x onerror=alert(1)>';
    const res = await http().post('/api/products').set('Cookie', cookies.ADMIN).send({ name, category: 'XSS', price: 0 }).expect(201);
    try {
      expect(res.headers['content-type']).toMatch(/^application\/json/);
      expect(res.body.name).toBe(name); // giao diện React tự escape khi hiển thị — xem test component frontend
    } finally {
      await prisma.product.delete({ where: { id: res.body.id } });
    }
  });
});

describe('Body bất thường', () => {
  it('JSON hỏng → 400 { error }, không lộ stack trace', async () => {
    const res = await http().post('/api/orders').set('Cookie', cookies.CASHIER).set('Content-Type', 'application/json').send('{"items": [').expect(400);
    expect(res.headers['content-type']).toMatch(/^application\/json/);
    expect(res.text).not.toMatch(/at .*\.js|node_modules|SyntaxError/);
  });

  it('body quá lớn (> 100 KB) → 413 { error }, không lộ stack trace', async () => {
    const huge = { items: Array.from({ length: 5000 }, () => ({ productId: bacXiu.id, size: 'M', qty: 1, note: 'x'.repeat(20) })) };
    const res = await http().post('/api/orders').set('Cookie', cookies.CASHIER).send(huge);
    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: expect.any(String) });
    expect(res.text).not.toMatch(/node_modules/);
  });

  it('đơn quá 50 dòng món → 400 (chặn đơn khổng lồ)', async () => {
    const items = Array.from({ length: 51 }, () => ({ productId: bacXiu.id, size: 'M', qty: 1 }));
    const res = await http().post('/api/orders').set('Cookie', cookies.CASHIER).send({ items }).expect(400);
    expect(res.body.error).toBe('Một đơn tối đa 50 dòng món');
  });
});
