-- Đơn đang chờ pha từ 10 phút trở lên (cùng ngưỡng viền đỏ ở màn quầy pha). Chỉ đọc.
-- Chạy: node database/scripts/query.mjs don-cho-pha-lau
SELECT
  o.code                                                         AS "Mã đơn",
  o.source::text                                                 AS "Nguồn",
  to_char(o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'HH24:MI') AS "Giờ tạo",
  FLOOR(EXTRACT(EPOCH FROM now() - o.created_at) / 60)::integer  AS "Đã chờ (phút)",
  u.full_name                                                    AS "Thu ngân"
FROM orders o
JOIN users u ON u.id = o.created_by
WHERE o.status = 'PENDING'
  AND o.created_at <= now() - interval '10 minutes'
ORDER BY o.created_at;
