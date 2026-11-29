// Database test cho thư mục database/ ở gốc: schema.sql không lệch migration; câu báo cáo chạy được, chỉ đọc, đúng số liệu.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { testDatabaseUrl } from '../test-database.js';

const DATABASE_DIR = join(import.meta.dirname, '..', '..', '..', 'database');
const QUERIES_DIR = join(DATABASE_DIR, 'queries');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: testDatabaseUrl() }) });

/** Chạy file báo cáo trong transaction CHỈ ĐỌC (giống database/scripts/query.mjs). */
async function report(name: string) {
  const sql = readFileSync(join(QUERIES_DIR, `${name}.sql`), 'utf8');
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    return tx.$queryRawUnsafe<Record<string, unknown>[]>(sql);
  });
}

beforeAll(async () => {
  // Bảo đảm có ít nhất một đơn trong 30 ngày để báo cáo có số liệu
  const user = await prisma.user.findUniqueOrThrow({ where: { username: 'thungan1' } });
  const den = await prisma.product.findUniqueOrThrow({ where: { name: 'Cà phê đen' } });
  await prisma.order.create({
    data: {
      code: `SQL-${crypto.randomUUID().slice(0, 12)}`,
      source: 'SHOPEEFOOD',
      total: 2 * den.price,
      createdById: user.id,
      items: { create: { productId: den.id, productName: den.name, size: 'M', qty: 2, unitPrice: den.price, lineTotal: 2 * den.price } },
    },
  });
});
afterAll(async () => {
  await prisma.$disconnect();
});

describe('database/schema.sql', () => {
  it('khớp các migration (sinh lại bằng node database/scripts/export-schema.mjs)', () => {
    const out = execFileSync(process.execPath, [join(DATABASE_DIR, 'scripts', 'export-schema.mjs'), '--check'], { encoding: 'utf8' });
    expect(out).toMatch(/khớp/);
  });
});

describe('database/queries/*.sql (báo cáo cho chủ quán)', () => {
  const files = readdirSync(QUERIES_DIR).filter((f) => f.endsWith('.sql'));

  it('có đủ các báo cáo đã ghi trong database/README.md', () => {
    expect(files.sort()).toEqual(['doanh-thu-theo-mon.sql', 'doanh-thu-theo-ngay.sql', 'doanh-thu-theo-nguon.sql', 'don-cho-pha-lau.sql']);
  });

  it.each(files.map((f) => f.replace(/\.sql$/, '')))('%s chạy được trong transaction chỉ đọc', async (name) => {
    await expect(report(name)).resolves.toBeInstanceOf(Array);
  });

  it('doanh thu theo nguồn: tổng các nguồn = tổng tiền đơn 30 ngày, tỷ lệ cộng lại 100%', async () => {
    const rows = await report('doanh-thu-theo-nguon');
    const [{ sum }] = await prisma.$queryRaw<[{ sum: bigint }]>`SELECT SUM(total) AS sum FROM orders WHERE created_at >= now() - interval '30 days'`;
    expect(rows.reduce((s, r) => s + Number(r['Doanh thu (đ)']), 0)).toBe(Number(sum));
    expect(rows.reduce((s, r) => s + Number(r['Tỷ lệ (%)']), 0)).toBeCloseTo(100, 0);
    expect(rows.map((r) => r['Nguồn'])).toContain('SHOPEEFOOD');
  });

  it('doanh thu theo món: tổng = Σ line_total; doanh thu theo ngày: tổng = Σ total', async () => {
    const byItem = await report('doanh-thu-theo-mon');
    const byDay = await report('doanh-thu-theo-ngay');
    const [{ items, orders }] = await prisma.$queryRaw<[{ items: bigint; orders: bigint }]>`
      SELECT (SELECT SUM(i.line_total) FROM order_items i JOIN orders o ON o.id = i.order_id WHERE o.created_at >= now() - interval '30 days') AS items,
             (SELECT SUM(total) FROM orders WHERE created_at >= now() - interval '30 days') AS orders`;
    expect(byItem.reduce((s, r) => s + Number(r['Doanh thu (đ)']), 0)).toBe(Number(items));
    expect(byDay.reduce((s, r) => s + Number(r['Doanh thu (đ)']), 0)).toBe(Number(orders));
  });

  it('báo cáo không ghi được dữ liệu (chế độ chỉ đọc chặn lệnh ghi)', async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
        await tx.$executeRawUnsafe("UPDATE products SET price = 0 WHERE name = 'Cà phê đen'");
      }),
    ).rejects.toThrow(/read-only/);
  });
});
