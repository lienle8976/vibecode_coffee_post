---
description: Typecheck, lint, test backend + frontend và tóm tắt kết quả
argument-hint: "[backend | frontend | e2e | sua]"
---

Tham số: **$ARGUMENTS** (để trống = backend + frontend, không e2e).

Chạy lần lượt, **không dừng ở bước đầu tiên bị lỗi**:

| Phần | Lệnh (trong thư mục tương ứng) |
|---|---|
| backend | `npm run typecheck` → `npm run lint` → `npm run test:cov` |
| backend e2e (khi tham số có `e2e`) | `npm run test:e2e:cov` → `npm run test:perf` — cần PostgreSQL đang chạy (`docker compose up -d db`) |
| frontend | `npm run typecheck` → `npm run lint` → `npm run test:cov` → `npm run build` |
| trình duyệt (khi tham số có `e2e`) | trong `e2e/`: `npm run stack:up` → `npm test` → `npm run stack:down` (stack Docker riêng, cổng 3100) |

Hoặc chạy hết một lệnh: `node scripts/run-all-tests.mjs` (→ `reports/TEST_REPORT.md`). Danh sách hạng mục: `TEST_CHECKLIST.md`.

Báo cáo bằng tiếng Việt:

| Phần | Bước | Kết quả | Đạt / Tổng |
|---|---|---|---|

Với mỗi lỗi / test đỏ: file:dòng, kỳ vọng và thực tế, và **phân loại**:
- **Đỏ đúng ý đồ:** test hồi quy của lỗi chưa sửa (xem `.claude/docs/requirements/use-case.md` mục 7) hoặc test cũ đỏ do vừa đổi luật
- **Lỗi mới:** cần sửa
- **Lỗi môi trường:** không kết nối được CSDL, thiếu biến môi trường, thiếu `npm install`…

**Không tự sửa** trừ khi tham số có `sua`.
