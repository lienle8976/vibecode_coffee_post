// API test nhóm Đăng nhập + health: hợp đồng HTTP (mã trạng thái, dạng JSON, cookie).
import request from 'supertest';
import { SESSION_COOKIE } from '../../src/config.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { SAMPLE_PASSWORD } from '../../src/seed-data.js';
import { createTestApp, loginCookie, type TestApp } from '../helpers.js';

let app: TestApp;
let prisma: PrismaService;
const http = () => request(app.getHttpServer());

beforeAll(async () => {
  ({ app, prisma } = await createTestApp());
});
afterAll(async () => {
  await app.close();
});

describe('POST /api/auth/login', () => {
  it('đúng tài khoản → 200 { user } và đặt cookie phiên', async () => {
    const res = await http().post('/api/auth/login').send({ username: 'thungan1', password: SAMPLE_PASSWORD }).expect(200);
    expect(res.body).toEqual({ user: { id: expect.any(Number), username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER' } });
    expect((res.headers['set-cookie'] as unknown as string[])[0]).toMatch(new RegExp(`^${SESSION_COOKIE}=`));
  });

  it('tên đăng nhập có khoảng trắng hai đầu vẫn đăng nhập được (schema trim)', async () => {
    await http().post('/api/auth/login').send({ username: '  thungan1 ', password: SAMPLE_PASSWORD }).expect(200);
  });

  it.each([
    ['sai mật khẩu', { username: 'thungan1', password: 'sai' }],
    ['tài khoản không tồn tại', { username: 'khongco', password: SAMPLE_PASSWORD }],
  ])('%s → 401 cùng một câu, không đặt cookie', async (_, body) => {
    const res = await http().post('/api/auth/login').send(body).expect(401);
    expect(res.body).toEqual({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('thiếu mật khẩu → 400 { error, details }', async () => {
    const res = await http().post('/api/auth/login').send({ username: 'thungan1' }).expect(400);
    expect(res.body.error).toBe('Vui lòng nhập mật khẩu');
    expect(res.body.details).toEqual([{ field: 'password', message: 'Vui lòng nhập mật khẩu' }]);
  });

  it('body không phải JSON hợp lệ → 400 dạng { error }', async () => {
    const res = await http().post('/api/auth/login').set('Content-Type', 'application/json').send('{"username":').expect(400);
    expect(res.body).toEqual({ error: expect.any(String) });
  });
});

describe('GET /api/auth/me · POST /api/auth/logout', () => {
  it('me trả đúng người trong phiên', async () => {
    const cookie = await loginCookie(app, 'phache1');
    const res = await http().get('/api/auth/me').set('Cookie', cookie).expect(200);
    expect(res.body.user).toMatchObject({ username: 'phache1', role: 'BARISTA' });
  });

  it('logout → 204 và cookie bị xóa (hết hạn)', async () => {
    const res = await http().post('/api/auth/logout').expect(204);
    const cleared = (res.headers['set-cookie'] as unknown as string[])[0] ?? '';
    expect(cleared).toMatch(new RegExp(`^${SESSION_COOKIE}=;`));
    expect(cleared).toMatch(/Expires=Thu, 01 Jan 1970/);
  });
});

describe('GET /api/health', () => {
  it('công khai → 200 { status: ok, db: ok }', async () => {
    await http().get('/api/health').expect(200, { status: 'ok', db: 'ok' });
  });

  it('mất kết nối CSDL → 503 câu tiếng Việt', async () => {
    const spy = vi.spyOn(prisma, '$queryRaw').mockRejectedValueOnce(new Error('ECONNREFUSED'));
    try {
      await http().get('/api/health').expect(503, { error: 'Không kết nối được cơ sở dữ liệu' });
    } finally {
      spy.mockRestore();
    }
  });

  it('đường dẫn không tồn tại → 404 câu tiếng Việt', async () => {
    await http().get('/api/khong-co').expect(404, { error: 'Không tìm thấy đường dẫn' });
  });
});
