// Ma trận phân quyền: MỌI route × (chưa đăng nhập + 4 vai trò) phải khớp cột "Quyền" trong .claude/docs/api/README.md.
// Route được phép gửi body sai cố ý → 400 / 404: chứng minh đã qua AuthGuard mà KHÔNG ghi dữ liệu.
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import { createTestApp, loginAll, type AccountRole, type TestApp } from '../helpers.js';

type Who = 'ANON' | AccountRole;
const WHO: Who[] = ['ANON', 'BARISTA', 'CASHIER', 'MANAGER', 'ADMIN'];

interface Case {
  method: 'get' | 'post' | 'patch';
  path: string; // đường dẫn thật để gọi
  route: string; // đường dẫn dạng OpenAPI để đối chiếu đủ route
  body?: object;
  expect: Record<Who, number>;
}

const row = (anon: number, barista: number, cashier: number, manager: number, admin: number): Record<Who, number> => ({
  ANON: anon,
  BARISTA: barista,
  CASHIER: cashier,
  MANAGER: manager,
  ADMIN: admin,
});

const MATRIX: Case[] = [
  { method: 'get', path: '/api/health', route: 'GET /api/health', expect: row(200, 200, 200, 200, 200) },
  { method: 'post', path: '/api/auth/login', route: 'POST /api/auth/login', body: {}, expect: row(400, 400, 400, 400, 400) },
  { method: 'post', path: '/api/auth/logout', route: 'POST /api/auth/logout', expect: row(204, 204, 204, 204, 204) },
  { method: 'get', path: '/api/auth/me', route: 'GET /api/auth/me', expect: row(401, 200, 200, 200, 200) },
  { method: 'get', path: '/api/products', route: 'GET /api/products', expect: row(401, 200, 200, 200, 200) },
  { method: 'post', path: '/api/products', route: 'POST /api/products', body: {}, expect: row(401, 403, 403, 403, 400) },
  { method: 'patch', path: '/api/products/1', route: 'PATCH /api/products/{id}', body: {}, expect: row(401, 403, 403, 403, 400) },
  { method: 'post', path: '/api/orders', route: 'POST /api/orders', body: { items: [] }, expect: row(401, 403, 400, 400, 400) },
  { method: 'get', path: '/api/orders', route: 'GET /api/orders', expect: row(401, 200, 403, 200, 200) },
  { method: 'get', path: '/api/orders/CP-999999', route: 'GET /api/orders/{code}', expect: row(401, 404, 404, 404, 404) },
  {
    method: 'patch',
    path: '/api/orders/CP-999999/done',
    route: 'PATCH /api/orders/{code}/done',
    expect: row(401, 404, 403, 404, 404),
  },
  // UC12: checklist kiểm thử có danh sách rủi ro bảo mật → chỉ chủ quán
  { method: 'get', path: '/api/test-checklist', route: 'GET /api/test-checklist', expect: row(401, 403, 403, 403, 200) },
];

let app: TestApp;
let cookies: Record<AccountRole, string>;

beforeAll(async () => {
  ({ app } = await createTestApp());
  cookies = await loginAll(app);
});
afterAll(async () => {
  await app.close();
});

describe('Ma trận phân quyền route × vai trò', () => {
  it('ma trận phủ ĐỦ mọi route của API (thêm route mới mà quên khai báo quyền → đỏ)', () => {
    const doc = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    const routes = Object.entries(doc.paths).flatMap(([path, ops]) => Object.keys(ops).map((m) => `${m.toUpperCase()} ${path}`));
    expect(routes.sort()).toEqual(MATRIX.map((c) => c.route).sort());
  });

  const cases = MATRIX.flatMap((c) => WHO.map((who) => ({ ...c, who, status: c.expect[who] })));
  it.each(cases)('$route — $who → $status', async ({ method, path, body, who, status }) => {
    let req = request(app.getHttpServer())[method](path);
    if (who !== 'ANON') req = req.set('Cookie', cookies[who]);
    const res = await (body ? req.send(body) : req);
    expect(res.status).toBe(status);
    if (status === 401) expect(res.body).toEqual({ error: 'Vui lòng đăng nhập' });
    if (status === 403) expect(res.body).toEqual({ error: 'Bạn không có quyền thực hiện thao tác này' });
  });
});
