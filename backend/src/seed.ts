// Chạy: npm run db:seed (máy) · node dist/seed.js (Docker, khi SEED_ON_START=true)
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from './config.js';
import { PrismaClient } from './generated/prisma/client.js';
import { seed } from './seed-data.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.databaseUrl }) });
try {
  const added = await seed(prisma);
  console.log(added ? 'Đã thêm dữ liệu mẫu (mật khẩu 123456).' : 'CSDL đã có dữ liệu, bỏ qua dữ liệu mẫu.');
} finally {
  await prisma.$disconnect();
}
