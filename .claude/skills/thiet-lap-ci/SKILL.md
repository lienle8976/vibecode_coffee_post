---
name: thiet-lap-ci
description: Dựng CI/CD cho CoffeePOS bằng GitHub Actions — backend (typecheck, lint, unit, e2e với PostgreSQL service), frontend (typecheck, lint, build), docker compose build — chặn merge khi đỏ và chỉ deploy khi xanh, kiểm tra /api/health sau deploy. Dùng khi người dùng hỏi cách chặn code lỗi trước khi lên máy bán hàng, muốn thêm CI, GitHub Actions, pipeline, deploy tự động.
---

# Thiết lập CI/CD

Trả lời câu hỏi của chủ quán: *"Có cách nào chặn code lỗi trước khi lên máy bán hàng không?"*

## 1. Workflow CI

Tạo `.github/workflows/ci.yml`:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: backend } }
    services:
      postgres:
        image: postgres:17-alpine
        env:
          POSTGRES_USER: coffeepos
          POSTGRES_PASSWORD: ci_only_password
          POSTGRES_DB: coffeepos
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U coffeepos" --health-interval 5s --health-timeout 5s --health-retries 10
    env:
      TEST_DATABASE_URL: postgresql://coffeepos:ci_only_password@localhost:5432/coffeepos_test
      JWT_SECRET: ci-only-secret-khong-dung-cho-production-0123456789
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm, cache-dependency-path: backend/package-lock.json }
      - run: npm ci
      - run: npx prisma generate
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test
      - run: npm run test:e2e

  frontend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: frontend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm, cache-dependency-path: frontend/package-lock.json }
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm run build

  docker:
    needs: [backend, frontend]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker compose build
        env: { POSTGRES_PASSWORD: ci_only_password, JWT_SECRET: ci-only-secret-khong-dung-cho-production-0123456789 }
```

Mật khẩu trong workflow chỉ dùng cho container CI dùng xong bỏ. Bí mật thật (SSH, token registry…) để trong **GitHub Secrets**.

Lưu ý: npm 11 có thể chặn script cài đặt; `backend/package.json` đã có `allowScripts` cho `prisma`, `@prisma/engines`, `esbuild`.

## 2. Chặn merge khi đỏ

Hướng dẫn người dùng (Claude không tự đổi cài đặt repo): GitHub → Settings → Branches → bảo vệ `main` → **Require status checks to pass** (chọn `backend`, `frontend`, `docker`) + **Require a pull request before merging**.

## 3. Deploy chỉ khi xanh

Hỏi người dùng nơi chạy (máy chủ riêng có Docker, hay dịch vụ khác). Với máy chủ Docker: thêm job `deploy` với `needs: [docker]`, `if: github.ref == 'refs/heads/main'`, build và đẩy image lên registry (GHCR) rồi SSH vào máy chủ chạy `docker compose pull && docker compose up -d`. Backend tự chạy migration khi khởi động.

## 4. Kiểm tra sau deploy

```yaml
- name: Kiểm tra /api/health
  run: |
    for i in 1 2 3 4 5 6; do curl -fsS "$URL/api/health" && exit 0; sleep 10; done
    exit 1
```

`/api/health` đã kiểm cả kết nối CSDL (`SELECT 1`), trả 503 nếu mất CSDL.

## 5. Xong việc

- Đẩy thử một nhánh có test đỏ để chứng minh CI chặn được (nếu người dùng đồng ý tạo PR).
- Cập nhật `.claude/docs/architecture/README.md` mục 7, `.claude/docs/conventions/development.md`, mục 8 "Câu hỏi của chủ quán" trong `.claude/docs/requirements/use-case.md`.
