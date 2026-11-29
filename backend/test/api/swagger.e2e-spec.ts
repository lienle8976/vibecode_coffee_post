// Tài liệu Swagger phải khớp code: đủ route, schema sinh từ zod (giới hạn qty, không có price), cookie phiên.
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/setup-app.js';
import { setupSwagger } from '../../src/swagger.js';

let app: INestApplication<App>;
let doc: {
  paths: Record<string, Record<string, { requestBody?: { content: Record<string, { schema: any }> }; security?: unknown[]; responses: Record<string, unknown> }>>;
  components: { securitySchemes?: Record<string, { in?: string; name?: string }> };
};

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = setupApp(moduleRef.createNestApplication());
  setupSwagger(app);
  await app.init();
  doc = (await request(app.getHttpServer()).get('/api/docs-json').expect(200)).body;
});

afterAll(async () => {
  await app.close();
});

describe('Swagger /api/docs', () => {
  it('trang Swagger UI mở được', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs').redirects(1).expect(200);
    expect(res.text).toContain('swagger');
  });

  it('liệt kê đủ các route của API', () => {
    expect(Object.keys(doc.paths).sort()).toEqual(
      [
        '/api/auth/login',
        '/api/auth/logout',
        '/api/auth/me',
        '/api/docs-json',
        '/api/health',
        '/api/orders',
        '/api/orders/{code}',
        '/api/orders/{code}/done',
        '/api/products',
        '/api/products/{id}',
        '/api/test-checklist',
      ].sort(),
    );
  });

  it('schema tạo đơn lấy từ zod: qty 1–50, size S/M/L, KHÔNG có price / total (L1, L2)', () => {
    const schema = doc.paths['/api/orders'].post.requestBody!.content['application/json'].schema;
    const item = schema.properties.items.items;
    expect(schema.properties.items.minItems).toBe(1);
    expect(item.properties.qty).toMatchObject({ type: 'integer', minimum: 1, maximum: 50 });
    expect(item.properties.size.enum).toEqual(['S', 'M', 'L']);
    expect(item.properties).not.toHaveProperty('price');
    expect(schema.properties).not.toHaveProperty('total');
  });

  it('route cần đăng nhập khai báo cookie phiên và 401 / 403; route công khai thì không', () => {
    expect(doc.components.securitySchemes?.coffeepos_session).toMatchObject({ in: 'cookie', name: 'coffeepos_session' });
    const createOrder = doc.paths['/api/orders'].post;
    expect(createOrder.security).toEqual([{ coffeepos_session: [] }]);
    expect(Object.keys(createOrder.responses)).toEqual(expect.arrayContaining(['201', '400', '401', '403']));
    expect(doc.paths['/api/auth/login'].post.security).toBeUndefined();
  });
});
