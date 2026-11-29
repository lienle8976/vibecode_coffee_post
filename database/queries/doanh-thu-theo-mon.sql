-- Món bán chạy theo size, 30 ngày gần nhất (tên món lấy từ order_items: tên lúc bán). Chỉ đọc.
-- Chạy: node database/scripts/query.mjs doanh-thu-theo-mon
SELECT
  i.product_name                       AS "Món",
  i.size::text                         AS "Size",
  SUM(i.qty)::integer                  AS "Số ly",
  SUM(i.line_total)                    AS "Doanh thu (đ)",
  MIN(i.unit_price)                    AS "Đơn giá thấp nhất (đ)",
  MAX(i.unit_price)                    AS "Đơn giá cao nhất (đ)"
FROM order_items i
JOIN orders o ON o.id = i.order_id
WHERE o.created_at >= now() - interval '30 days'
GROUP BY i.product_name, i.size
ORDER BY "Doanh thu (đ)" DESC, "Món", "Size";
