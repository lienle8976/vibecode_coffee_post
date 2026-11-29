// Unit test AuthService: Prisma giả (vi.fn), bcrypt và JwtService thật.
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

const jwt = new JwtService({ secret: 'unit-test-secret-khong-dung-that-0123456789' });
const HASH = bcrypt.hashSync('123456', 4); // 4 vòng cho test nhanh
const thungan = { id: 3, username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER', isActive: true, passwordHash: HASH };

function service(found: unknown) {
  const findUnique = vi.fn().mockResolvedValue(found);
  const prisma = { user: { findUnique } } as unknown as PrismaService;
  return { auth: new AuthService(prisma, jwt), findUnique };
}

const WRONG = new UnauthorizedException('Sai tên đăng nhập hoặc mật khẩu');

afterEach(() => vi.restoreAllMocks());

describe('AuthService.login', () => {
  it('đúng mật khẩu → trả user KHÔNG có passwordHash và token chứa sub + role', async () => {
    const { auth, findUnique } = service(thungan);
    const { user, token } = await auth.login({ username: 'thungan1', password: '123456' });
    expect(findUnique).toHaveBeenCalledWith({ where: { username: 'thungan1' } });
    expect(user).toEqual({ id: 3, username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER' });
    expect(user).not.toHaveProperty('passwordHash');
    await expect(jwt.verifyAsync(token)).resolves.toMatchObject({ sub: 3, role: 'CASHIER' });
  });

  it('sai mật khẩu → 401 câu chung', async () => {
    await expect(service(thungan).auth.login({ username: 'thungan1', password: 'sai' })).rejects.toThrow(WRONG);
  });

  it('tài khoản không tồn tại → cùng câu 401 và VẪN chạy bcrypt (không lộ qua thời gian phản hồi)', async () => {
    const compare = vi.spyOn(bcrypt, 'compare');
    await expect(service(null).auth.login({ username: 'khongco', password: '123456' })).rejects.toThrow(WRONG);
    expect(compare).toHaveBeenCalledTimes(1);
  });

  it('tài khoản bị khóa (isActive = false) dù đúng mật khẩu → 401', async () => {
    await expect(service({ ...thungan, isActive: false }).auth.login({ username: 'thungan1', password: '123456' })).rejects.toThrow(WRONG);
  });
});
