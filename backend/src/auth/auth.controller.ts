import { Body, Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiError, ApiSession } from '../common/swagger-responses.js';
import { config, SESSION_COOKIE } from '../config.js';
import { loginSchema, type LoginInput } from './auth.schema.js';
import { AuthService } from './auth.service.js';
import { CurrentUser, Public, type SessionUser } from './roles.js';

const USER_EXAMPLE = { user: { id: 3, username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER' } };

@ApiTags('Đăng nhập')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'UC01 Đăng nhập', description: 'Đúng tài khoản → đặt cookie phiên httpOnly `coffeepos_session` (12 giờ).' })
  @ApiOkResponse({ description: 'Đăng nhập thành công', schema: { example: USER_EXAMPLE } })
  @ApiError(400, 'Thiếu tên đăng nhập / mật khẩu')
  @ApiError(401, 'Sai tên đăng nhập hoặc mật khẩu')
  async login(@Body({ schema: loginSchema }) body: LoginInput, @Res({ passthrough: true }) res: Response) {
    const { user, token } = await this.auth.login(body);
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.cookieSecure,
      path: '/',
      maxAge: config.sessionHours * 3600 * 1000,
    });
    return { user };
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Đăng xuất (xóa cookie phiên)' })
  @ApiNoContentResponse({ description: 'Đã xóa cookie' })
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  @Get('me')
  @ApiOperation({ summary: 'Người dùng đang đăng nhập' })
  @ApiOkResponse({ schema: { example: USER_EXAMPLE } })
  @ApiSession()
  me(@CurrentUser() user: SessionUser) {
    return { user };
  }
}
