import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { SESSION_COOKIE } from '../config.js';
import { IS_PUBLIC, Role, ROLES, ROLES_KEY, SessionUser } from './roles.js';

/**
 * Guard toàn cục (đăng ký APP_GUARD trong AppModule): MỌI route cần đăng nhập trừ khi gắn @Public().
 * Nhờ vậy không thể quên kiểm tra đăng nhập như lỗi thật "POST /api/orders không gọi authorize()".
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: SessionUser }>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== 'string' || !token) throw new UnauthorizedException('Vui lòng đăng nhập');

    let payload: { sub: number; username: string; fullName: string; role: Role };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Phiên đăng nhập đã hết, vui lòng đăng nhập lại');
    }
    if (!ROLES.includes(payload.role)) throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
    req.user = { id: payload.sub, username: payload.username, fullName: payload.fullName, role: payload.role };

    const allowed = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if (allowed && !allowed.includes(req.user.role)) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
    }
    return true;
  }
}
