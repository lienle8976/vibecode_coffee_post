-- Doanh thu theo ngày (giờ Việt Nam), 30 ngày gần nhất. Chỉ đọc.
-- Chạy: node database/scripts/query.mjs doanh-thu-theo-ngay
SELECT
  (o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS "Ngày",
  COUNT(*)                                             AS "Số đơn",
  SUM(o.total)                                         AS "Doanh thu (đ)",
  ROUND(AVG(o.total))::integer                         AS "TB mỗi đơn (đ)",
  SUM((SELECT SUM(i.qty) FROM order_items i WHERE i.order_id = o.id))::integer AS "Số ly"
FROM orders o
WHERE o.created_at >= now() - interval '30 days'
GROUP BY 1
ORDER BY 1 DESC;
