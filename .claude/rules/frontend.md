---
paths:
  - "frontend/**"
---

# Rule: Frontend (Next.js 16 + Tailwind 4)

Bố cục từng màn: `.claude/docs/ui-ux/README.md` và wireframe. Next 16 khác kiến thức cũ: đọc `frontend/node_modules/next/dist/docs/` trước khi dùng API chưa chắc.

## Cấu trúc

- Mỗi màn một `src/app/<route>/page.tsx`. Màn sau đăng nhập bọc trong `<AppShell roles={[...]}>` (`src/components/app-shell.tsx`): kiểm tra phiên, menu theo vai trò, sai vai trò thì chuyển về màn chính của vai trò đó. Đây chỉ là trải nghiệm; quyền thật do backend kiểm.
- `cacheComponents` đang bật: component đọc URL lúc render (`useParams`, `usePathname`, `useSearchParams`) trong route động phải nằm trong `<Suspense>` (xem `receipt/[code]/page.tsx`), nếu không `next build` sẽ lỗi.
- Lớp Tailwind và component dùng chung ở `src/components/ui.tsx` (`btnPrimary`, `btnSuccess`, `btnOutline`, `input`, `Alert`, `Modal`, `Loading`). Màu quán: `coffee-900/700/600/100`, nguồn đơn `grab`, `shopee` (khai báo trong `globals.css`).

## Gọi API

- Chỉ gọi qua `api()` trong `src/lib/api.ts` (đường dẫn `/api/...` cùng nguồn, cookie httpOnly tự đi kèm). Lỗi ném `ApiError` với câu `error` của server; 401 tự về `/login`.
- **Không gửi `price` / `total`** khi tạo đơn: chỉ `{ productId, size, qty }`. Tạm tính trên giao diện chỉ để xem; hóa đơn lấy số từ response của server.
- Không đọc biến môi trường bí mật ở frontend; không dùng tiền tố `NEXT_PUBLIC_` cho bí mật.

## Trải nghiệm

- Màn thu ngân dùng trên màn cảm ứng: nút cao ≥ 44px (`min-h-11`), thao tác chính ≤ 3 lần chạm.
- Nút gửi bị vô hiệu khi đang gửi (chống tạo 2 đơn); lỗi hiện bằng `<Alert>` gần nơi thao tác, **không** dùng `alert()` / `confirm()`.
- Ô số lượng: `type="number" min=1 max=50 step=1`; ô sai viền đỏ. Server vẫn kiểm lại.
- Mọi màn có trạng thái đang tải, trống, lỗi. Tiền hiển thị bằng `money()` (`35.000 đ`), giờ bằng `dateTime()` / `clock()` theo giờ Việt Nam.
- Không dùng `dangerouslySetInnerHTML` với dữ liệu từ server / người dùng.
- Nút chỉ có icon phải có `aria-label`; ô nhập có `<label>`.
