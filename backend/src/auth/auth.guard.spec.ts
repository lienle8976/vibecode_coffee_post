// Unit test AuthGuard: chạy guard thật với JwtService thật, chỉ giả lập ExecutionContext (không cần CSDL / HTTP).
import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { SESSION_COOKIE } from '../config.js';
import { AuthGuard } from './auth.guard.js';
import { Public, Roles, type Role, type SessionUser } from './roles.js';

const SECRET = 'unit-test-secret-khong-dung-that-0123456789';
const jwt = new JwtService({ secret: SECRET, signOptions: { expiresIn: '12h' } });
const guard = new AuthGuard(new Reflector(), jwt);

const CASHIER = { sub: 3, username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER' };

/** Dựng ExecutionContext giả cho một route có (hoặc không) @Public / @Roles. */
function context(token: string | undefined, route: { public?: boolean; roles?: Role[] } = {}) {
  const handler = () => undefined;
  class FakeController {}
  if (route.public) Public()(handler);
  if (route.roles) Roles(...route.roles)(handler);
  const req: { cookies: Record<string, string>; user?: SessionUser } = {
    cookies: token === undefined ? {} : { [SESSION_COOKIE]: token },
  };
  const ctx = {
    getHandler: () => handler,
    getClass: () => FakeController,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { ctx, req };
}

describe('AuthGuard', () => {
  it('route @Public() cho qua kể cả khi không có cookie', async () => {
    await expect(guard.canActivate(context(undefined, { public: true }).ctx)).resolves.toBe(true);
  });

  it.each([undefined, ''])('không có cookie phiên (%s) → 401 "Vui lòng đăng nhập"', async (token) => {
    await expect(guard.canActivate(context(token).ctx)).rejects.toThrow(new UnauthorizedException('Vui lòng đăng nhập'));
  });

  it('token ký bằng khóa khác → 401 phiên hết', async () => {
    const forged = await new JwtService({ secret: 'khoa-cua-ke-gian-0123456789-0123456789' }).signAsync(CASHIER);
    await expect(guard.canActivate(context(forged).ctx)).rejects.toThrow('Phiên đăng nhập đã hết, vui lòng đăng nhập lại');
  });

  it('token đã hết hạn → 401', async () => {
    // Cùng khóa nhưng không đặt expiresIn mặc định, để tự ghi exp ở quá khứ
    const expired = await new JwtService({ secret: SECRET }).signAsync({ ...CASHIER, exp: Math.floor(Date.now() / 1000) - 60 });
    await expect(guard.canActivate(context(expired).ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('token "alg: none" (không chữ ký) → 401', async () => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ ...CASHIER, role: 'ADMIN' })}.`;
    await expect(guard.canActivate(context(unsigned).ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('vai trò lạ trong token (đúng chữ ký) → 401 phiên không hợp lệ', async () => {
    const weird = await jwt.signAsync({ ...CASHIER, role: 'SUPERADMIN' });
    await expect(guard.canActivate(context(weird).ctx)).rejects.toThrow('Phiên đăng nhập không hợp lệ');
  });

  it('token hợp lệ → gắn req.user chỉ gồm id, username, fullName, role', async () => {
    const { ctx, req } = context(await jwt.signAsync(CASHIER));
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.user).toEqual({ id: 3, username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER' });
  });

  it('@Roles("ADMIN") với thu ngân → 403', async () => {
    const { ctx } = context(await jwt.signAsync(CASHIER), { roles: ['ADMIN'] });
    await expect(guard.canActivate(ctx)).rejects.toThrow(new ForbiddenException('Bạn không có quyền thực hiện thao tác này'));
  });

  it('@Roles("ADMIN") với chủ quán → cho qua', async () => {
    const { ctx } = context(await jwt.signAsync({ ...CASHIER, sub: 1, username: 'admin', role: 'ADMIN' }), { roles: ['ADMIN'] });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });
});
