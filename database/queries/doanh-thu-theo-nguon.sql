-- Doanh thu theo nguồn đơn (Tại quầy / GrabFood / ShopeeFood), 30 ngày gần nhất. Chỉ đọc.
-- Chạy: node database/scripts/query.mjs doanh-thu-theo-nguon
SELECT
  o.source::text                                                    AS "Nguồn",
  COUNT(*)                                                          AS "Số đơn",
  SUM(o.total)                                                      AS "Doanh thu (đ)",
  ROUND(100.0 * SUM(o.total) / NULLIF(SUM(SUM(o.total)) OVER (), 0), 1) AS "Tỷ lệ (%)"
FROM orders o
WHERE o.created_at >= now() - interval '30 days'
GROUP BY o.source
ORDER BY "Doanh thu (đ)" DESC;
