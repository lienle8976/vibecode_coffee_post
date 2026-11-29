// Hàm dùng chung cho test trong test/: dựng app Nest thật (cùng setupApp với main.ts), đăng nhập lấy cookie.
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { SESSION_COOKIE } from '../src/config.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { SAMPLE_PASSWORD } from '../src/seed-data.js';
import { setupApp } from '../src/setup-app.js';

export type TestApp = INestApplication<App>;

/** Tài khoản mẫu theo vai trò (src/seed-data.ts). */
export const ACCOUNTS = { ADMIN: 'admin', MANAGER: 'quanly', CASHIER: 'thungan1', BARISTA: 'phache1' } as const;
export type AccountRole = keyof typeof ACCOUNTS;

export async function createTestApp(): Promise<{ app: TestApp; prisma: PrismaService }> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = setupApp(moduleRef.createNestApplication<TestApp>());
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

/** Đăng nhập và trả chuỗi `coffeepos_session=...` để gắn vào header Cookie. */
export async function loginCookie(app: TestApp, username: string, password = SAMPLE_PASSWORD): Promise<string> {
  const res = await request(app.getHttpServer()).post('/api/auth/login').send({ username, password }).expect(200);
  const setCookie = res.headers['set-cookie'] as unknown as string[];
  const cookie = setCookie.find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) throw new Error('Không nhận được cookie phiên');
  return cookie.split(';')[0] ?? '';
}

/** Cookie của cả 4 vai trò. */
export async function loginAll(app: TestApp): Promise<Record<AccountRole, string>> {
  const entries = await Promise.all(
    (Object.keys(ACCOUNTS) as AccountRole[]).map(async (role) => [role, await loginCookie(app, ACCOUNTS[role])] as const),
  );
  return Object.fromEntries(entries) as Record<AccountRole, string>;
}

/** Tìm món mẫu theo tên (giá đọc từ CSDL, không ghi cứng). */
export function product(prisma: PrismaService, name: string) {
  return prisma.product.findUniqueOrThrow({ where: { name }, select: { id: true, name: true, price: true } });
}
