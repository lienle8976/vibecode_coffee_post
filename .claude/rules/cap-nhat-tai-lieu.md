# Rule: Thay đổi code phải cập nhật tài liệu

Mỗi khi thêm, sửa hoặc xóa một tính năng, endpoint, bảng, test hay workflow, **cập nhật tài liệu trong `.claude/docs/` cùng lượt làm việc** trước khi báo xong. Tài liệu không khớp với code thì việc **chưa được coi là xong**.

## Bản đồ tài liệu

| Thư mục | File | Nội dung |
|---|---|---|
| `requirements/` | `use-case.md` | Vai trò, use case, luật bán hàng L1–L5, lỗi thật, câu hỏi chủ quán |
| `requirements/diagrams/` | `01-tong-quan.puml`, `02-ban-hang.puml` | Sơ đồ use case tổng quan; chi tiết luồng bán hàng (include / extend). Sơ đồ chỉ vẽ **yêu cầu**, không vẽ lỗi của code hiện tại (lỗi ghi ở `use-case.md` mục 7) |
| `architecture/` | `README.md` | Thành phần, luồng tạo đơn, kiểm thử, CI/CD, quyết định thiết kế (mục đánh số cố định) |
| `architecture/` | `database.md` | Bảng, cột, ràng buộc, ERD |
| `api/` | `README.md` | Endpoint: input, output, mã lỗi, quyền |
| `conventions/` | `README.md`, `development.md`, `git.md` | Quy ước code + test, cài đặt và lệnh, commit |
| `ui-ux/` | `README.md` | Các trang HTML, bố cục, trạng thái giao diện, bảng màn hình ↔ use case |
| `ui-ux/` | `design-system.md` | Màu (token + tương phản), chữ, khoảng cách, component `ui.tsx`, trạng thái, in hóa đơn |
| `ui-ux/` | `wireframe-man-hinh.drawio` | Wireframe: mỗi trang draw.io một màn hình, kèm ghi chú vàng (tác nhân, use case, API, luật) |
| `database/` (gốc dự án) | `README.md`, `schema.sql`, `queries/` | Cách dùng CSDL, schema đầy đủ (sinh từ migration), báo cáo SQL chỉ đọc |

Hook `nhac-cap-nhat-docs` tự nhắc mục cần cập nhật sau mỗi lần sửa file code; bảng dưới là nguồn của lời nhắc đó.

## Thay đổi gì thì cập nhật ở đâu

| Thay đổi | Cập nhật |
|---|---|
| Thêm / sửa controller, route trong `backend/src/` | **`api/README.md`**; `architecture/README.md` mục 2–3 nếu đổi module / luồng |
| Sửa `backend/prisma/schema.prisma`, thêm migration | `architecture/database.md` (bảng, ràng buộc, ERD); chạy `node database/scripts/export-schema.mjs`; kiểm tra lại `database/queries/` (test `sql-files.e2e-spec.ts`) |
| Đổi màu / chữ / component dùng chung (`globals.css`, `components/ui.tsx`) | `ui-ux/design-system.md` |
| Thêm / sửa báo cáo trong `database/queries/` | `database/README.md`; danh sách file trong `backend/test/database/sql-files.e2e-spec.ts` |
| Thêm / sửa / bỏ test | `TEST_CHECKLIST.md` (số test, trạng thái) |
| Đổi luật bán hàng / cách tính tiền (`backend/src/orders/pricing.ts`, `*.schema.ts`) | `requirements/use-case.md` mục 6; `.claude/rules/nghiep-vu-ban-hang.md`; `architecture/README.md` mục 4 |
| Sửa / phát hiện một lỗi thật | `requirements/use-case.md` mục 7: tên test hồi quy, trạng thái |
| Thêm / đổi cách chạy test, thư mục test | `architecture/README.md` mục 6; `conventions/README.md` mục Kiểm thử; `conventions/development.md` |
| Đổi `docker-compose.yml`, Dockerfile, workflow CI | `architecture/README.md` mục 7; `conventions/development.md`; `CLAUDE.md` nếu đổi lệnh |
| Đổi vai trò, `@Roles`, `AuthGuard` | `requirements/use-case.md` mục 3; cột "Quyền" trong `api/README.md`; `NAV` trong `frontend/src/lib/format.ts` |
| Thêm / sửa trang trong `frontend/src/app/` | `ui-ux/README.md` (bảng route + mô tả màn); trang tương ứng trong `ui-ux/wireframe-man-hinh.drawio`; `requirements/use-case.md` nếu đổi use case |
| Đổi use case | `requirements/use-case.md` mục 4 **và** sơ đồ trong `requirements/diagrams/` (render thử). Use case mới có luồng chi tiết riêng → thêm file `NN-ten-luong.puml` tiếp số |
| Thêm thư viện, biến môi trường, script npm | `conventions/development.md`; `.env.example`; `CLAUDE.md` nếu đổi lệnh thường dùng |
| Ra quyết định thiết kế có đánh đổi | `architecture/README.md` mục 8 |

## Cách làm

1. Trước khi code, đọc phần liên quan trong `architecture/README.md` và `requirements/use-case.md`.
2. Code xong, rà bảng trên và sửa **đúng mục bị ảnh hưởng**. Không viết lại cả tài liệu.
3. Sửa file `.puml` thì render thử để chắc không lỗi cú pháp, xuất ảnh ra thư mục tạm, **không** để `.png` trong `.claude/docs/`:
   ```powershell
   java -jar "$HOME/.vscode/extensions/jebbs.plantuml-2.18.1/plantuml.jar" -charset UTF-8 -tpng -o <thư mục tạm> .claude/docs/requirements/diagrams/*.puml
   ```
4. Khi báo xong việc, liệt kê ngắn **các mục tài liệu đã cập nhật**, hoặc nói rõ là không cần đổi.

## Viết tài liệu

- Viết tiếng Việt, giữ giọng văn và cấu trúc bảng đang có.
- Mô tả **hệ thống đang chạy thế nào**. Không ghi lịch sử kiểu "đã sửa ngày…", việc đó để cho git.
- Tên file, hàm, bảng, cột, endpoint phải khớp đúng với code.
