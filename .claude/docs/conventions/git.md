# Quy ước Git

## Nhánh

- `main`: luôn chạy được, CI xanh (`npm test` qua hết). Được bảo vệ: chỉ merge qua pull request khi job `test` thành công.
- Nhánh làm việc: `feat/<ten-ngan>`, `fix/<ten-ngan>`, `docs/<ten-ngan>`. Ví dụ `feat/thanh-toan`, `fix/dong-ca-sai-tien`.

## Commit message (Conventional Commits, mô tả tiếng Việt)

```
<type>(<scope>): <mô tả ngắn, ≤ 72 ký tự, không chấm cuối>

- Chi tiết thay đổi (nếu cần)
```

| type | Khi nào |
|---|---|
| `feat` | Thêm chức năng |
| `fix` | Sửa lỗi |
| `refactor` | Đổi cấu trúc code, không đổi hành vi |
| `style` | Giao diện / CSS, không đổi logic |
| `docs` | Chỉ sửa tài liệu |
| `chore` | Cấu hình, thư viện, script |
| `test` | Thêm / sửa kiểm thử |

`scope` gợi ý: `backend`, `frontend`, `orders`, `products`, `auth`, `receipt`, `bar`, `db`, `docker`, `ci`, `claude`.

Ví dụ:
```
test(orders): thêm test hồi quy cho qty âm và price giả

- LỖI: qty = -1, 0, 51 phải trả 400 (đang đỏ, chưa sửa)
- LỖI: tổng tiền phải theo giá CSDL, bỏ qua price gửi lên
```
```
fix(orders): chặn qty ngoài 1–50 bằng schema zod và CHECK trong CSDL
```

Bài kiểm thử nên tách commit **test trước** (`test: …`, đỏ) và **sửa sau** (`fix: …`, xanh) để thấy rõ test đã bắt được lỗi.

## Không commit

- `.env`, `.env.local`… (chỉ commit `.env.example`)
- `node_modules/`, `dist/`, `.next/`, `coverage/`, `.vercel/`
- `backend/src/generated/` (Prisma Client sinh tự động)
- `.claude/settings.local.json`

## Với Claude Code

Claude **không tự commit**. Muốn commit thì gõ `/commit`: Claude kiểm tra, viết message theo file này và commit, nhưng không push.
