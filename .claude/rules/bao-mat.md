# Rule: Bảo mật và phân quyền

- `AuthGuard` đăng ký toàn cục (`APP_GUARD`): **mọi** route cần đăng nhập. Chỉ gắn `@Public()` cho đăng nhập, đăng xuất, health. Route mới giới hạn vai trò bằng `@Roles(...)` và phải có test `401` / `403`. (Bản cũ có lỗi thật: `POST /api/orders` quên `authorize()`; guard toàn cục làm lỗi này không thể lặp lại do quên.)
- Ma trận quyền: cột "Quyền" trong `.claude/docs/api/README.md` và bảng vai trò trong `.claude/docs/requirements/use-case.md`; code phải khớp hai nơi này. Frontend ẩn menu theo vai trò chỉ là trải nghiệm, **không** phải phân quyền.
- Người thao tác lấy từ phiên (`@CurrentUser()`), không bao giờ từ body.
- Mật khẩu băm bằng `bcryptjs` (10 vòng); đăng nhập sai luôn trả cùng một câu, kể cả khi tài khoản không tồn tại (có so với mã băm giả). Không trả `passwordHash`.
- Phiên: JWT ký bằng `JWT_SECRET` (≥ 32 ký tự), lưu trong cookie `coffeepos_session` `httpOnly`, `sameSite: 'lax'`, `secure` khi `COOKIE_SECURE=true` (chạy sau HTTPS), hết hạn sau 12 giờ.
- Bí mật (`POSTGRES_PASSWORD`, `JWT_SECRET`…) chỉ trong `.env` (không commit) hoặc biến môi trường / Secrets của CI. Thêm biến mới vào `.env.example` **không kèm giá trị thật**. Không đưa bí mật vào image Docker (`.dockerignore` loại `.env*`).
- Cổng PostgreSQL và backend chỉ mở cho `127.0.0.1` trong `docker-compose.yml`; người dùng ngoài chỉ vào qua frontend.
- Claude không đọc, in ra hay sửa `.env` (hook `protect-files`, `block-dangerous` chặn).
