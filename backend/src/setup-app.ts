import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { createValidationPipe } from './common/validation.js';

/** Cấu hình dùng chung cho main.ts và e2e test, để test chạy đúng như máy thật. */
export function setupApp<T extends INestApplication>(app: T): T {
  // Không gửi "X-Powered-By: Express" (lộ công nghệ server cho kẻ dò lỗ hổng) — test/security
  (app.getHttpAdapter().getInstance() as { disable(setting: string): void }).disable('x-powered-by');
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();
  return app;
}
