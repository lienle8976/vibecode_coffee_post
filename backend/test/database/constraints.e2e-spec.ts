// Database test: ràng buộc trong PostgreSQL (lớp chặn thứ hai sau zod), migration khớp schema.prisma, seed lặp lại an toàn.
// Ghi THẲNG bằng Prisma để bỏ qua mọi kiểm tra của API — chỉ CSDL được phép chặn.
import { execFileSync } from 'node:child_process';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { seed } from '../../src/seed-data.js';
import { testDatabaseUrl } from '../test-database.js';

const url = testDatabaseUrl();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
let userId: number;
let productId: number;

beforeAll(async () => {
  userId = (await prisma.user.findUniqueOrThrow({ where: { username: 'thungan1' } })).id;
  productId = (await prisma.product.findUniqueOrThrow({ where: { name: 'Bạc xỉu' } })).id;
});
afterAll(async () => {
  await prisma.$disconnect();
});

/** Thử tạo một đơn 1 dòng với giá trị tùy ý; trả lỗi CSDL (nếu có). Không để lại dữ liệu. */
async function tryOrder(item: { qty: number; unitPrice: number; lineTotal: number }, total = item.lineTotal) {
  return prisma
    .$transaction(async (tx) => {
      await tx.order.create({
        data: {
          code: `DB-${crypto.randomUUID().slice(0, 12)}`,
          total,
          createdById: userId,
          items: { create: { productId, productName: 'Bạc xỉu', size: 'M', ...item } },
        },
      });
      throw new Error('ROLLBACK'); // luôn hủy, chỉ để xem CSDL có chặn trước không
    })
    .catch((e: unknown) => (e instanceof Error ? e.message : String(e)));
}

describe('CHECK constraints', () => {
  it.each([0, -1, 51])('qty = %s bị CSDL chặn (order_items_qty_check)', async (qty) => {
    expect(await tryOrder({ qty, unitPrice: 1000, lineTotal: 1000 * qty }, 0)).toMatch(/order_items_qty_check/);
  });

  it.each([1, 50])('qty biên = %s được CSDL chấp nhận', async (qty) => {
    expect(await tryOrder({ qty, unitPrice: 1000, lineTotal: 1000 * qty })).toBe('ROLLBACK');
  });

  it('line_total ≠ unit_price × qty bị chặn (chống sửa tiền một dòng)', async () => {
    expect(await tryOrder({ qty: 2, unitPrice: 35000, lineTotal: 1 })).toMatch(/order_items_line_total_check/);
  });

  it('đơn giá âm bị chặn', async () => {
    expect(await tryOrder({ qty: 1, unitPrice: -1, lineTotal: -1 }, 0)).toMatch(/order_items_unit_price_check/);
  });

  it('tổng đơn âm bị chặn', async () => {
    expect(await tryOrder({ qty: 1, unitPrice: 0, lineTotal: 0 }, -1)).toMatch(/orders_total_check/);
  });

  it('giá món âm bị chặn', async () => {
    await expect(prisma.product.update({ where: { id: productId }, data: { price: -1 } })).rejects.toThrow(/products_price_check/);
  });

  it('đủ 5 CHECK viết tay trong migration', async () => {
    const rows = await prisma.$queryRaw<{ conname: string }[]>`SELECT conname FROM pg_constraint
      WHERE contype = 'c' AND connamespace = 'public'::regnamespace ORDER BY conname`;
    expect(rows.map((r) => r.conname)).toEqual([
      'order_items_line_total_check',
      'order_items_qty_check',
      'order_items_unit_price_check',
      'orders_total_check',
      'products_price_check',
    ]);
  });
});

describe('UNIQUE và khóa ngoại', () => {
  it('trùng tên món → P2002', async () => {
    await expect(prisma.product.create({ data: { name: 'Bạc xỉu', category: 'x', price: 1 } })).rejects.toMatchObject({ code: 'P2002' });
  });

  it('trùng mã hóa đơn → P2002', async () => {
    const code = `DB-${crypto.randomUUID().slice(0, 12)}`;
    await prisma.order.create({ data: { code, total: 0, createdById: userId } });
    try {
      await expect(prisma.order.create({ data: { code, total: 0, createdById: userId } })).rejects.toMatchObject({ code: 'P2002' });
    } finally {
      await prisma.order.delete({ where: { code } });
    }
  });

  it('không xóa được món đã có trong hóa đơn (ON DELETE RESTRICT)', async () => {
    const code = `DB-${crypto.randomUUID().slice(0, 12)}`;
    await prisma.order.create({
      data: {
        code,
        total: 35000,
        createdById: userId,
        items: { create: { productId, productName: 'Bạc xỉu', size: 'M', qty: 1, unitPrice: 35000, lineTotal: 35000 } },
      },
    });
    try {
      await expect(prisma.product.delete({ where: { id: productId } })).rejects.toThrow();
      expect(await prisma.product.count({ where: { id: productId } })).toBe(1);
    } finally {
      await prisma.order.delete({ where: { code } }); // order_items xóa theo (ON DELETE CASCADE)
    }
  });

  it('đơn tham chiếu người dùng không tồn tại → lỗi khóa ngoại', async () => {
    await expect(prisma.order.create({ data: { code: 'DB-FK', total: 0, createdById: 999999 } })).rejects.toThrow();
  });
});

describe('Migration và seed', () => {
  it('CSDL sau "migrate deploy" khớp schema.prisma (không lệch, không thiếu migration)', () => {
    // exit code 0 = không khác biệt; 2 = có khác biệt → execFileSync ném lỗi
    // Gọi thẳng CLI Prisma bằng Node (không qua npx / shell → chạy giống nhau trên Windows và Linux)
    const out = execFileSync(
      process.execPath,
      ['node_modules/prisma/build/index.js', 'migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code'],
      { env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8' },
    );
    expect(out).toMatch(/No difference|empty migration/i);
  });

  it('seed chạy lại khi đã có dữ liệu → không thêm gì, không ghi đè giá', async () => {
    const before = await Promise.all([prisma.user.count(), prisma.product.count()]);
    expect(await seed(prisma)).toBe(false);
    expect(await Promise.all([prisma.user.count(), prisma.product.count()])).toEqual(before);
  });

  it('mật khẩu mẫu được lưu dạng mã băm bcrypt, không phải chữ thường', async () => {
    const users = await prisma.user.findMany({ select: { passwordHash: true } });
    for (const u of users) expect(u.passwordHash).toMatch(/^\$2[aby]\$10\$/);
  });
});
