---
description: Kiểm tra rồi tạo commit theo quy ước Conventional Commits (tiếng Việt)
argument-hint: "[ghi chú thêm cho commit message]"
allowed-tools: Bash(git status), Bash(git diff *), Bash(git log *), Bash(git add *), Bash(git commit *), Bash(npm test), Bash(npm run lint), Bash(npm run typecheck), PowerShell(git status), PowerShell(git diff *), PowerShell(git log *), PowerShell(git add *), PowerShell(git commit *), PowerShell(npm test), PowerShell(npm run lint), PowerShell(npm run typecheck)
---

Người dùng gõ `/commit` tức là **cho phép commit** trong lượt này. Ghi chú thêm: $ARGUMENTS

1. `git status` và `git diff` để xem thay đổi. Nếu có file `.env` (trừ `.env.example`), `node_modules`, `dist/`, `.next/`, `backend/src/generated/`, `coverage/`, `.claude/settings.local.json` trong danh sách sắp commit thì **dừng lại và cảnh báo**.
2. Chạy kiểm tra cho phần có thay đổi: `backend/` → `npm run typecheck`, `npm run lint`, `npm test`; `frontend/` → `npm run typecheck`, `npm run lint`. Có lỗi / test đỏ thì báo:
   - Đỏ **ngoài** các test lỗi thật đã biết → **không commit**.
   - Chỉ đỏ ở test hồi quy của lỗi thật chưa sửa (bước "viết test trước" của bài) → hỏi người dùng có muốn commit không, ghi rõ trong message.
3. Kiểm tra code thay đổi đã cập nhật `.claude/docs/` theo `.claude/rules/cap-nhat-tai-lieu.md` chưa; thiếu thì nhắc người dùng trước.
4. Nếu thay đổi gồm nhiều việc không liên quan, đề xuất tách thành nhiều commit.
5. Viết message theo `.claude/docs/conventions/git.md`:
   ```
   <type>(<scope>): <mô tả ngắn tiếng Việt, ≤ 72 ký tự>

   - Chi tiết 1
   - Chi tiết 2
   ```
6. `git add` đúng các file liên quan (không dùng `git add -A` mù quáng), rồi `git commit`.
7. **Không `git push`** trừ khi người dùng yêu cầu rõ.
8. Báo lại: hash commit, message, danh sách file.
