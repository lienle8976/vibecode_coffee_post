import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginInput } from './auth.schema.js';
import type { SessionUser } from './roles.js';

// Mã băm giả: vẫn chạy bcrypt khi tên đăng nhập không tồn tại để thời gian phản hồi không lộ điều đó
const DUMMY_HASH = bcrypt.hashSync('khong-phai-mat-khau-that', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** Kiểm tra tài khoản; trả người dùng + token để đặt vào cookie httpOnly. */
  async login({ username, password }: LoginInput): Promise<{ user: SessionUser; token: string }> {
    const found = await this.prisma.user.findUnique({ where: { username } });
    const ok = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
    if (!found || !ok || !found.isActive) throw new UnauthorizedException('Sai tên đăng nhập hoặc mật khẩu');

    const user: SessionUser = { id: found.id, username: found.username, fullName: found.fullName, role: found.role };
    const token = await this.jwt.signAsync({ sub: user.id, username: user.username, fullName: user.fullName, role: user.role });
    return { user, token };
  }
}
