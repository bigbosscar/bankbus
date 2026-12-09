-- ============================================================================
-- Bank_bus — индексийн үр нөлөөг EXPLAIN ANALYZE-аар харуулах
-- ----------------------------------------------------------------------------
-- Зорилго: `idx_transaction_account_date (account_id, trans_date)` индекс
-- байгаа үед болон байхгүй үед төлөвлөгч ямар план сонгохыг харьцуулна.
--
-- Анхаар: хүснэгт нь ердөө 33 мөртэй тул PostgreSQL зөвхөн мөр уншихад
-- seq scan сонгох нь БУРУУ БИШ — жижиг хүснэгтэд индекс унших нь илүү
-- үнэтэй. Доорх 2 ба 3-р хэсэг нь индекс хэрхэн ажиллаж, ямар план
-- үүсгэдгийг харуулна. Мөр олон болмогц төлөвлөгч өөрөө Index Scan сонгоно.
--
-- Ажиллуулах:
--   psql -d bank_bus -f db/index-demo.sql
--   node scripts/run-checks.mjs
-- ============================================================================

\pset pager off
\pset border 2

\echo ''
\echo '=== 1) Индекс байгаа үед төлөвлөгч юу сонгосон бэ ==='
EXPLAIN (ANALYZE, BUFFERS)
SELECT transaction_id, trans_date, amount
  FROM "transaction"
 WHERE account_id = 1
 ORDER BY trans_date DESC
 LIMIT 10;

\echo ''
\echo '=== 2) Индекс ТҮР хасагдсан үе (ROLLBACK тул буцаж сэргэнэ) ==='
BEGIN;
DROP INDEX idx_transaction_account_date;
EXPLAIN (ANALYZE, BUFFERS)
SELECT transaction_id, trans_date, amount
  FROM "transaction"
 WHERE account_id = 1
 ORDER BY trans_date DESC
 LIMIT 10;
ROLLBACK;

\echo ''
\echo '=== 3) Индексийг албадан ашиглах (enable_seqscan = off) ==='
SET enable_seqscan = off;
EXPLAIN (ANALYZE, BUFFERS)
SELECT transaction_id, trans_date, amount
  FROM "transaction"
 WHERE account_id = 1
 ORDER BY trans_date DESC
 LIMIT 10;
RESET enable_seqscan;

\echo ''
\echo '=== 4) "transaction" хүснэгтийн индексүүд ==='
SELECT indexname AS "Индекс", indexdef AS "Тодорхойлолт"
  FROM pg_indexes
 WHERE schemaname = 'public' AND tablename = 'transaction'
 ORDER BY indexname;

\echo ''
\echo '=== 5) Индексгүй FK багана байна уу (query-д ашиглагдахгүй бол алдагдал) ==='
SELECT c.conrelid::regclass::text AS "Хүснэгт",
       a.attname                  AS "FK багана",
       COUNT(i.indexrelid)        AS "Индекс"
  FROM pg_constraint c
  JOIN pg_attribute a
    ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
  LEFT JOIN pg_index i
    ON i.indrelid = c.conrelid
   AND a.attnum = ANY (i.indkey)
 WHERE c.contype = 'f'
   AND c.connamespace = 'public'::regnamespace
 GROUP BY 1, 2
 ORDER BY 3, 1, 2;
