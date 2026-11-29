// API test luồng sau khi tạo đơn: hóa đơn (UC08), hàng đợi quầy pha (UC10), đánh dấu xong, đơn app (UC09).
// Luật tạo đơn L1–L5 và lỗi hồi quy nằm ở orders.e2e-spec.ts — không lặp lại ở đây.
import request from 'supertest';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { createTestApp, loginAll, product, type AccountRole, type TestApp } from '../helpers.js';

let app: TestApp;
let prisma: PrismaService;
let cookies: Record<AccountRole, string>;
let bacXiu: { id: number; price: number };
const http = () => request(app.getHttpServer());

const createOrder = async (body: object = { items: [{ productId: bacXiu.id, size: 'M', qty: 1 }] }) =>
  (await http().post('/api/orders').set('Cookie', cookies.CASHIER).send(body).expect(201)).body as {
    code: string;
    externalCode: string | null;
    source: string;
  };

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
  cookies = await loginAll(app);
  bacXiu = await product(prisma, 'Bạc xỉu');
});
afterAll(async () => {
  await app.close();
});

describe('GET /api/orders/:code (hóa đơn)', () => {
  it('trả đơn kèm items và người tạo, KHÔNG lộ thông tin tài khoản khác', async () => {
    const { code } = await createOrder();
    const res = await http().get(`/api/orders/${code}`).set('Cookie', cookies.CASHIER).expect(200);
    expect(res.body).toMatchObject({ code, status: 'PENDING', total: bacXiu.price, createdBy: { username: 'thungan1', fullName: 'Thu ngân 1' } });
    expect(Object.keys(res.body.createdBy).sort()).toEqual(['fullName', 'username']);
    expect(res.body.items).toHaveLength(1);
  });

  it('mã đúng định dạng nhưng không có → 404', async () => {
    await http().get('/api/orders/CP-999999').set('Cookie', cookies.CASHIER).expect(404, { error: 'Không tìm thấy hóa đơn CP-999999' });
  });

  it.each(['123', 'CP-12', "CP-000001' OR 1=1"])('mã sai định dạng %s → 400', async (code) => {
    await http().get(`/api/orders/${encodeURIComponent(code)}`).set('Cookie', cookies.CASHIER).expect(400);
  });
});

describe('Quầy pha: GET /api/orders + PATCH /api/orders/:code/done', () => {
  it('hàng đợi pending xếp cũ nhất trước; đánh dấu xong thì chuyển sang done', async () => {
    const first = await createOrder();
    const second = await createOrder();
    const pending = (await http().get('/api/orders?status=pending').set('Cookie', cookies.BARISTA).expect(200)).body as { code: string }[];
    const codes = pending.map((o) => o.code);
    expect(codes.indexOf(first.code)).toBeLessThan(codes.indexOf(second.code));

    const done = await http().patch(`/api/orders/${first.code}/done`).set('Cookie', cookies.BARISTA).expect(200);
    expect(done.body).toMatchObject({ code: first.code, status: 'DONE', completedAt: expect.any(String) });

    const after = (await http().get('/api/orders').set('Cookie', cookies.BARISTA).expect(200)).body as { code: string }[];
    expect(after.map((o) => o.code)).not.toContain(first.code); // mặc định status=pending
    const doneList = (await http().get('/api/orders?status=done').set('Cookie', cookies.BARISTA).expect(200)).body as { code: string }[];
    expect(doneList[0]?.code).toBe(first.code); // done: mới nhất trước
  });

  it('bấm "đã pha xong" lần hai → 404 (không đổi lại completedAt)', async () => {
    const { code } = await createOrder();
    const once = await http().patch(`/api/orders/${code}/done`).set('Cookie', cookies.BARISTA).expect(200);
    await http().patch(`/api/orders/${code}/done`).set('Cookie', cookies.BARISTA).expect(404, { error: `Không có đơn ${code} đang chờ pha` });
    const row = await prisma.order.findUniqueOrThrow({ where: { code } });
    expect(row.completedAt?.toISOString()).toBe(once.body.completedAt);
  });

  it('status lạ → 400', async () => {
    await http().get('/api/orders?status=all').set('Cookie', cookies.BARISTA).expect(400);
  });
});

describe('UC09 đơn GrabFood / ShopeeFood', () => {
  it('đơn app lưu externalCode (đã trim); cùng luật tính tiền', async () => {
    const order = await createOrder({ items: [{ productId: bacXiu.id, size: 'L', qty: 1 }], source: 'GRABFOOD', externalCode: ' GF-1 ' });
    expect(order).toMatchObject({ source: 'GRABFOOD', externalCode: 'GF-1', total: bacXiu.price + 6000 });
  });

  it('đơn tại quầy bỏ externalCode dù client gửi', async () => {
    const order = await createOrder({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }], source: 'COUNTER', externalCode: 'X' });
    expect(order.externalCode).toBeNull();
  });

  it('nguồn đơn lạ → 400', async () => {
    await http()
      .post('/api/orders')
      .set('Cookie', cookies.CASHIER)
      .send({ items: [{ productId: bacXiu.id, size: 'M', qty: 1 }], source: 'BAEMIN' })
      .expect(400);
  });
});
