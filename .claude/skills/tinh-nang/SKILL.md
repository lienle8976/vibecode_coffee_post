---
name: tinh-nang
description: Làm một tính năng / thay đổi luật trọn vẹn cho CoffeePOS (hiểu yêu cầu → kế hoạch → test trước → code backend NestJS + frontend Next.js → cập nhật .claude/docs → chạy kiểm tra → báo cáo). Dùng khi người dùng yêu cầu thêm chức năng mới hoặc đổi luật bán hàng (ví dụ đổi phụ thu size L).
argument-hint: <mô tả tính năng>
---

Làm tính năng sau cho CoffeePOS: **$ARGUMENTS**

Làm theo đúng thứ tự:

1. **Hiểu yêu cầu.** Đọc `.claude/docs/requirements/use-case.md` (luật L1–L5) và phần liên quan trong `.claude/docs/architecture/README.md`. Mơ hồ về nghiệp vụ (ai được làm, tính tiền thế nào) thì **hỏi trước khi code**.
2. **Lên kế hoạch ngắn** (tối đa 10 dòng): vai trò; endpoint; schema zod; hàm thuần; bảng / cột; trang Next.js; test cần thêm / sửa; tài liệu cần sửa.
3. **Chạy test hiện có trước** (`cd backend; npm test`) để biết trạng thái ban đầu. Nếu tính năng **đổi luật** (ví dụ phụ thu size L), test cũ nào đỏ sau khi đổi chính là **chỗ cần sửa**: liệt kê cho người dùng trước khi sửa kỳ vọng.
4. **Viết / sửa test cho hành vi mới** (skill `viet-test`), chạy để thấy đỏ.
5. **Code** theo `.claude/rules/`: endpoint theo skill `tao-api`, CSDL theo skill `thay-doi-csdl`, giao diện theo `.claude/rules/frontend.md`.
6. **Kiểm tra** (hoặc `/kiem-tra`): backend `typecheck`, `lint`, `test`, `test:e2e`; frontend `typecheck`, `lint`, `build`. Sửa đến khi xanh.
7. **Cập nhật tài liệu** theo bảng trong `.claude/rules/cap-nhat-tai-lieu.md`.
8. **Báo cáo** bằng tiếng Việt:
   - Đã làm gì (theo file)
   - Test: thêm / sửa những test nào, test cũ nào đã đỏ do đổi luật
   - Các mục tài liệu đã cập nhật
   - Cách thử bằng tay: `docker compose up -d --build`, tài khoản nào, màn nào
   - Việc còn bỏ ngỏ (nếu có)
