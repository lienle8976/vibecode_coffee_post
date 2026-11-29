// API test UC12 GET /api/test-checklist (quyền 401/403 nằm trong ma trận phân quyền).
import request from 'supertest';
import { createTestApp, loginCookie, type TestApp } from '../helpers.js';

let app: TestApp;

beforeAll(async () => {
  ({ app } = await createTestApp());
});
afterAll(async () => {
  await app.close();
});

describe('GET /api/test-checklist', () => {
  it('chủ quán nhận nội dung TEST_CHECKLIST.md + 15 hạng mục + tóm tắt', async () => {
    const res = await request(app.getHttpServer()).get('/api/test-checklist').set('Cookie', await loginCookie(app, 'admin')).expect(200);
    expect(Object.keys(res.body).sort()).toEqual(['items', 'markdown', 'summary', 'updatedAt']);
    expect(res.body.markdown).toMatch(/^# TEST CHECKLIST/);
    expect(res.body.items).toHaveLength(15);
    expect(res.body.summary.categories).toBe(15);
    expect(res.body.summary.ok + res.body.summary.warn + res.body.summary.skip).toBe(15);
    expect(res.body.summary.total).toMatch(/test/);
  });

  it('quản lý (không phải chủ quán) → 403', async () => {
    await request(app.getHttpServer()).get('/api/test-checklist').set('Cookie', await loginCookie(app, 'quanly')).expect(403);
  });
});
