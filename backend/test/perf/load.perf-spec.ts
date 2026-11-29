// Performance / load test: app Nest thật + database *_test, bắn tải bằng autocannon.
// Quán ~150 đơn/ngày, cao điểm 7h–9h với 2 quầy (≈ 1 đơn/phút). Kịch bản dưới đây gấp hàng trăm lần mức đó
// để có biên an toàn; ngưỡng p99 đặt rộng cho máy CI.  Chạy: `npm run test:perf` → reports/perf.json
import { mkdirSync, writeFileSync } from 'node:fs';
import autocannon, { type Result } from 'autocannon';
import { SAMPLE_PASSWORD } from '../../src/seed-data.js';
import { createTestApp, loginCookie, product, type TestApp } from '../helpers.js';

let app: TestApp;
let base: string;
let cookie: string;
let productId: number;
const summary: Record<string, { requests: number; rps: number; p50: number; p99: number; errors: number; non2xx: number }> = {};

beforeAll(async () => {
  let prisma;
  ({ app, prisma } = await createTestApp());
  await app.listen(0, '127.0.0.1');
  base = await app.getUrl(); // http://127.0.0.1:<cổng ngẫu nhiên>
  cookie = await loginCookie(app, 'thungan1');
  productId = (await product(prisma, 'Bạc xỉu')).id;
});

afterAll(async () => {
  await app.close();
  mkdirSync('reports', { recursive: true });
  writeFileSync('reports/perf.json', JSON.stringify(summary, null, 2));
  console.table(summary);
});

/** `path` phải ghép vào url: autocannon bỏ qua tùy chọn path ở cấp ngoài cùng. */
async function load(name: string, { path, ...opts }: Omit<autocannon.Options, "url"> & { path: string }): Promise<Result> {
  const result = await autocannon({ ...opts, url: `${base}${path}` });
  summary[name] = {
    requests: result.requests.total,
    rps: Math.round(result.requests.average),
    p50: result.latency.p50,
    p99: result.latency.p99,
    errors: result.errors + result.timeouts,
    non2xx: result.non2xx,
  };
  return result;
}

describe('Tải giờ cao điểm', () => {
  it('POST /api/orders: 500 đơn, 10 kết nối song song → không lỗi, p99 < 500 ms', async () => {
    const r = await load('POST /api/orders', {
      connections: 10,
      amount: 500,
      method: 'POST',
      path: '/api/orders',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ items: [{ productId, size: 'L', qty: 2 }] }),
    });
    expect(r.errors + r.timeouts).toBe(0);
    expect(r.non2xx).toBe(0);
    expect(r.latency.p99).toBeLessThan(500);
  });

  it('GET /api/products (màn bán hàng mở): 2.000 lượt, 20 kết nối → p99 < 300 ms', async () => {
    const r = await load('GET /api/products', { connections: 20, amount: 2000, path: '/api/products', headers: { cookie } });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latency.p99).toBeLessThan(300);
  });

  it('GET /api/orders (quầy pha tự làm mới 5 giây/lần): 1.000 lượt, 10 kết nối → p99 < 500 ms', async () => {
    const barista = await loginCookie(app, 'phache1');
    const r = await load('GET /api/orders', { connections: 10, amount: 1000, path: '/api/orders', headers: { cookie: barista } });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latency.p99).toBeLessThan(500);
  });

  it('POST /api/auth/login (đầu ca, bcrypt 10 vòng): 50 lượt, 5 kết nối → p99 < 1.500 ms', async () => {
    const r = await load('POST /api/auth/login', {
      connections: 5,
      amount: 50,
      method: 'POST',
      path: '/api/auth/login',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: 'thungan1', password: SAMPLE_PASSWORD }),
    });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latency.p99).toBeLessThan(1500);
  });
});
