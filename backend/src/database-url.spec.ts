// Unit test databaseUrl(): chọn / ghép chuỗi kết nối, mã hóa ký tự đặc biệt trong mật khẩu.
import { databaseUrl } from './database-url.js';

describe('databaseUrl', () => {
  it('ưu tiên DATABASE_URL nếu có', () => {
    expect(databaseUrl({ DATABASE_URL: 'postgresql://a:b@h:1/d', POSTGRES_PASSWORD: 'x' })).toBe('postgresql://a:b@h:1/d');
  });

  it('không có DATABASE_URL lẫn POSTGRES_PASSWORD → undefined (prisma generate không cần CSDL)', () => {
    expect(databaseUrl({})).toBeUndefined();
  });

  it('ghép từ POSTGRES_* với giá trị mặc định (localhost:5434/coffeepos)', () => {
    expect(databaseUrl({ POSTGRES_PASSWORD: 'pw' })).toBe('postgresql://coffeepos:pw@localhost:5434/coffeepos');
  });

  it('dùng đủ biến tùy chỉnh và mã hóa ký tự đặc biệt trong mật khẩu', () => {
    expect(databaseUrl({ POSTGRES_USER: 'u', POSTGRES_PASSWORD: 'p@ss/w:rd', DB_PORT: '6000', POSTGRES_DB: 'shop' })).toBe(
      'postgresql://u:p%40ss%2Fw%3Ard@localhost:6000/shop',
    );
  });
});
