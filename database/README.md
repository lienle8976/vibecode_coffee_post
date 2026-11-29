# database/

Mọi thứ thuộc về **CSDL PostgreSQL** của CoffeePOS mà không phải code backend:
- bản schema đầy đủ để đọc;
- báo cáo SQL cho chủ quán;
- sao lưu và phục hồi.

Mô tả bảng, ràng buộc và ERD: [`.claude/docs/architecture/database.md`](../.claude/docs/architecture/database.md).

```
database/
  schema.sql            # SINH TỰ ĐỘNG: toàn bộ SQL tạo bảng + CHECK (ghép từ migration). Không sửa tay
  queries/              # báo cáo chỉ đọc cho chủ quán
    doanh-thu-theo-ngay.sql   doanh-thu-theo-mon.sql   doanh-thu-theo-nguon.sql   don-cho-pha-lau.sql
  scripts/
    export-schema.mjs   # sinh lại schema.sql (--check: báo lệch)
    query.mjs           # chạy một báo cáo trong container, chế độ chỉ đọc
    backup.mjs          # pg_dump → backups/coffeepos-<ngày-giờ>.dump
    restore.mjs         # pg_restore (ghi đè, cần --xac-nhan)
  backups/              # file sao lưu — KHÔNG commit (chứa dữ liệu thật)
```

## Nguồn sự thật: `backend/prisma/`

Cấu trúc bảng **chỉ** được đổi qua Prisma:
1. sửa `backend/prisma/schema.prisma`;
2. chạy `npm run db:migrate -- --name <ten>`;
3. viết thêm CHECK bằng tay vào `migration.sql` vừa sinh (skill `thay-doi-csdl`);
4. chạy `node database/scripts/export-schema.mjs` để cập nhật `schema.sql`.

Migration nằm trong `backend/` vì image Docker của backend tự chạy `prisma migrate deploy` khi khởi động. Build context của image chỉ là thư mục `backend/`, nên không đặt migration ở đây được.

Test `backend/test/database/sql-files.e2e-spec.ts` sẽ đỏ trong hai trường hợp:
- `schema.sql` lệch với migration;
- một báo cáo không chạy được hoặc tính sai tổng.

Dữ liệu mẫu (4 tài khoản, 8 món) ở `backend/src/seed-data.ts` (TypeScript vì cần băm mật khẩu bằng bcrypt), chỉ thêm khi CSDL trống.

## Báo cáo cho chủ quán (chỉ đọc)

```powershell
node database/scripts/query.mjs                        # liệt kê báo cáo
node database/scripts/query.mjs doanh-thu-theo-ngay    # 30 ngày gần nhất, theo giờ Việt Nam
node database/scripts/query.mjs doanh-thu-theo-mon     # món + size bán chạy
node database/scripts/query.mjs doanh-thu-theo-nguon   # Tại quầy / GrabFood / ShopeeFood, tỷ lệ %
node database/scripts/query.mjs don-cho-pha-lau        # đơn chờ pha ≥ 10 phút
```

Script chạy `psql` trong container `coffeepos_db` với `default_transaction_read_only=on`: lỡ câu SQL có lệnh ghi thì PostgreSQL từ chối. Không cần đọc `.env`, vì dùng user / database có sẵn trong container.

Thêm báo cáo:
1. tạo `queries/<ten>.sql`, chỉ chứa **một** câu `SELECT`, tên cột tiếng Việt;
2. thêm tên file vào test `sql-files.e2e-spec.ts`.

## Sao lưu và phục hồi

```powershell
node database/scripts/backup.mjs                                              # chạy được khi đang bán (chỉ đọc)
node database/scripts/restore.mjs database/backups/coffeepos-20261129-1330.dump --xac-nhan
```

- **Nên sao lưu mỗi ngày sau giờ đóng cửa**, rồi chép file ra ngoài máy quầy (USB, ổ mạng, cloud). File chứa dữ liệu thật: mã băm mật khẩu, doanh thu.
- Phục hồi **ghi đè** toàn bộ dữ liệu. Script từ chối nếu thiếu `--xac-nhan`, và chạy trong một transaction nên lỗi giữa chừng thì dữ liệu cũ giữ nguyên. Trình tự:
  1. Sao lưu bản hiện tại.
  2. `docker compose stop backend`
  3. Phục hồi.
  4. `docker compose start backend`
- Chọn container khác bằng `--container <tên>`, ví dụ để thử phục hồi vào một container tạm trước.

## Kết nối trực tiếp

```powershell
docker exec -it coffeepos_db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'   # psql trong container
```

Từ máy (pgAdmin, DBeaver…): `localhost:5434` (`DB_PORT`), user / mật khẩu theo `.env`. Cổng chỉ mở cho `127.0.0.1`.

| Database | Dùng cho |
|---|---|
| `coffeepos` | Ứng dụng |
| `coffeepos_test` | Test backend (tự tạo, **xóa sạch** mỗi lần chạy test) |
| `coffeepos_e2e` | Stack E2E riêng (`scripts/e2e-stack.mjs`), nằm trên tmpfs, mất khi tắt |
