import bcrypt from 'bcryptjs';
import type { PrismaClient } from './generated/prisma/client.js';

export const SAMPLE_PASSWORD = '123456';

export const SAMPLE_USERS = [
  { username: 'admin', fullName: 'Chủ quán', role: 'ADMIN' },
  { username: 'quanly', fullName: 'Quản lý', role: 'MANAGER' },
  { username: 'thungan1', fullName: 'Thu ngân 1', role: 'CASHIER' },
  { username: 'phache1', fullName: 'Pha chế 1', role: 'BARISTA' },
] as const;

export const SAMPLE_PRODUCTS = [
  { name: 'Cà phê đen', category: 'Cà phê', price: 29000 },
  { name: 'Cà phê sữa', category: 'Cà phê', price: 32000 },
  { name: 'Bạc xỉu', category: 'Cà phê', price: 35000 },
  { name: 'Cold brew', category: 'Cà phê', price: 45000 },
  { name: 'Trà đào cam sả', category: 'Trà', price: 45000 },
  { name: 'Trà vải', category: 'Trà', price: 45000 },
  { name: 'Matcha đá xay', category: 'Đá xay', price: 55000 },
  { name: 'Cookie đá xay', category: 'Đá xay', price: 55000 },
];

/** Thêm dữ liệu mẫu khi CSDL còn trống. Có dữ liệu rồi thì không đụng (giữ giá admin đã sửa). */
export async function seed(prisma: PrismaClient): Promise<boolean> {
  if ((await prisma.user.count()) > 0) return false;
  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);
  await prisma.$transaction([
    prisma.user.createMany({ data: SAMPLE_USERS.map((u) => ({ ...u, passwordHash })) }),
    prisma.product.createMany({ data: SAMPLE_PRODUCTS }),
  ]);
  return true;
}
