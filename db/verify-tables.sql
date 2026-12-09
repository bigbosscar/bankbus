-- ============================================================================
-- Bank_bus — хүснэгт бүрийн ачааллын шалгалт
-- ----------------------------------------------------------------------------
-- Гэрийн даалгавар: "CREATE TABLE файлаа бичиж, жишиг өгөгдлөө ачаалсны дараа
-- хүснэгт бүрт SELECT ажиллуулж шалга."
--
-- 1) schema.sql-ийн 16 хүснэгт бүрд COUNT(*) ажиллуулна.
-- 2) Дараа нь төлөөлөх гурван хүснэгтээс SELECT * LIMIT 3 харуулж, баганын
--    утгууд зөв буусан эсэхийг шалгана.
--
-- Ажиллуулах:
--   psql -d bank_bus -f db/verify-tables.sql
--   node scripts/run-checks.mjs
-- ============================================================================

\pset border 2
\pset pager off
\x off

\echo '=== 1) Хүснэгт бүрийн мөрийн тоо ==='
SELECT 'customer'                 AS "Хүснэгт", COUNT(*) AS "Мөр" FROM customer
UNION ALL SELECT 'account',                     COUNT(*) FROM account
UNION ALL SELECT 'cards',                       COUNT(*) FROM cards
UNION ALL SELECT 'loans',                       COUNT(*) FROM loans
UNION ALL SELECT 'loan_payments',               COUNT(*) FROM loan_payments
UNION ALL SELECT 'savings',                     COUNT(*) FROM savings
UNION ALL SELECT 'transaction',                 COUNT(*) FROM "transaction"
UNION ALL SELECT 'transfers',                   COUNT(*) FROM transfers
UNION ALL SELECT 'beneficiaries',               COUNT(*) FROM beneficiaries
UNION ALL SELECT 'bill_payments',               COUNT(*) FROM bill_payments
UNION ALL SELECT 'income',                      COUNT(*) FROM income
UNION ALL SELECT 'scheduled_payments',          COUNT(*) FROM scheduled_payments
UNION ALL SELECT 'notifications',               COUNT(*) FROM notifications
UNION ALL SELECT 'support_tickets',             COUNT(*) FROM support_tickets
UNION ALL SELECT 'login_history',               COUNT(*) FROM login_history
UNION ALL SELECT 'transaction_categories',      COUNT(*) FROM transaction_categories
 ORDER BY 1;

\echo ''
\echo '=== 2) Төлөөлөх хүснэгтүүдээс SELECT * LIMIT 3 ==='

\echo '--- customer ---'
SELECT customer_id, name, email, verification_status, created_date IS NOT NULL AS has_created
  FROM customer ORDER BY customer_id LIMIT 3;

\echo '--- account ---'
SELECT account_id, customer_id, account_number, account_type, balance, currency, status
  FROM account ORDER BY account_id LIMIT 3;

\echo '--- "transaction" ---'
SELECT transaction_id, account_id, trans_type, amount, balance_after, reference_number
  FROM "transaction" ORDER BY transaction_id LIMIT 3;

\echo ''
\echo '=== 3) Схемд бүртгэгдсэн хүснэгт ба баганын тоо ==='
SELECT t.table_name AS "Хүснэгт", COUNT(c.column_name) AS "Багана"
  FROM information_schema.tables t
  JOIN information_schema.columns c
    ON c.table_schema = t.table_schema AND c.table_name = t.table_name
 WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
 GROUP BY t.table_name
 ORDER BY t.table_name;
