// Xác thực phiên trên app thật: cookie bị sửa / giả / hết hạn, thuộc tính cookie, đăng xuất.
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { SESSION_COOKIE } from '../../src/config.js';
import { SAMPLE_PASSWORD } from '../../src/seed-data.js';
import { createTestApp, loginCookie, type TestApp } from '../helpers.js';

let app: TestApp;
const me = (cookie: string) => request(app.getHttpServer()).get('/api/auth/me').set('Cookie', cookie);
const EXPIRED = 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại';

beforeAll(async () => {
  ({ app } = await createTestApp());
});
afterAll(async () => {
  await app.close();
});

describe('Cookie phiên', () => {
  it('cookie có HttpOnly, SameSite=Lax, Path=/, hạn 12 giờ', async () => {
    const res = await request(app.getHttpServer()).post('/api/auth/login').send({ username: 'admin', password: SAMPLE_PASSWORD }).expect(200);
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0] ?? '';
    expect(cookie).toMatch(/; HttpOnly/);
    expect(cookie).toMatch(/; SameSite=Lax/);
    expect(cookie).toMatch(/; Path=\//);
    expect(cookie).toMatch(/; Max-Age=43200/);
  });

  it('token không lộ mật khẩu / mã băm trong phần payload', async () => {
    const token = (await loginCookie(app, 'admin')).split('=')[1] ?? '';
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(['exp', 'fullName', 'iat', 'role', 'sub', 'username']);
  });
});

describe('Token bị can thiệp', () => {
  it('thu ngân sửa role trong payload thành ADMIN (không ký lại) → 401', async () => {
    const [h, p, s] = ((await loginCookie(app, 'thungan1')).split('=')[1] ?? '').split('.');
    const payload = JSON.parse(Buffer.from(p ?? '', 'base64url').toString()) as Record<string, unknown>;
    const tampered = `${h}.${Buffer.from(JSON.stringify({ ...payload, role: 'ADMIN' })).toString('base64url')}.${s}`;
    await me(`${SESSION_COOKIE}=${tampered}`).expect(401, { error: EXPIRED });
    await request(app.getHttpServer()).post('/api/products').set('Cookie', `${SESSION_COOKIE}=${tampered}`).send({}).expect(401);
  });

  it('token ký bằng khóa đoán được → 401', async () => {
    const forged = await new JwtService({ secret: 'secret' }).signAsync({ sub: 1, username: 'admin', fullName: 'x', role: 'ADMIN' });
    await me(`${SESSION_COOKIE}=${forged}`).expect(401, { error: EXPIRED });
  });

  it('token hết hạn (đúng khóa) → 401', async () => {
    const expired = await new JwtService({ secret: process.env.JWT_SECRET }).signAsync({
      sub: 1,
      username: 'admin',
      fullName: 'x',
      role: 'ADMIN',
      exp: Math.floor(Date.now() / 1000) - 1,
    });
    await me(`${SESSION_COOKIE}=${expired}`).expect(401, { error: EXPIRED });
  });

  it('cookie tên khác / token gửi qua header Authorization không được chấp nhận', async () => {
    const token = (await loginCookie(app, 'admin')).split('=')[1] ?? '';
    await me(`session=${token}`).expect(401);
    await request(app.getHttpServer()).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
  });
});
