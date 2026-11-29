---
description: Review thay đổi hiện tại bằng agent code-reviewer và ui-reviewer
argument-hint: "[file hoặc thư mục, để trống = toàn bộ thay đổi]"
---

Review phạm vi: **$ARGUMENTS** (để trống thì lấy toàn bộ thay đổi chưa commit qua `git status` / `git diff`; chưa có git thì hỏi người dùng phạm vi).

1. Xác định danh sách file thay đổi.
2. Gọi **song song**:
   - agent `code-reviewer` cho `backend/**`, `docker-compose.yml`, `**/Dockerfile`, `.github/workflows/**`
   - agent `ui-reviewer` cho `frontend/**` (bỏ qua nếu không có)
3. Gộp kết quả thành một báo cáo tiếng Việt, sắp xếp theo mức độ:

   | Mức | File:dòng | Vấn đề | Cách sửa |
   |---|---|---|---|

4. Cuối báo cáo: kết luận **Sẵn sàng commit** hoặc **Cần sửa trước khi commit**. **Không tự sửa**; hỏi người dùng có muốn sửa không.
