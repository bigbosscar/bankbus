-- ============================================================================
-- Bank_bus — тайлангийн §4-д оруулах psql-ийн бодит гаралт
-- ----------------------------------------------------------------------------
-- Гурван асуулгыг ажиллуулж, гаралтыг docs/psql-output.txt файлд бичнэ.
-- `\qecho` мөрүүд мөн тэр файлд ордог тул аль хүснэгт аль асуулгынх нь
-- тодорхой харагдана.
--
-- Ажиллуулах (репозиторийн үндэсээс):
--   powershell -ExecutionPolicy Bypass -File scripts\psql.ps1 -f db\report-excerpt.sql
-- эсвэл:
--   psql -d bank_bus -f db/report-excerpt.sql
-- ============================================================================

\pset border 2
\pset pager off

\o docs/psql-output.txt

\qecho '=================================================================='
\qecho 'Банк Бус — psql-ийн бодит гаралт (2026-12-09)'
\qecho 'Сервер: PostgreSQL 19  ·  Датабааз: bank_bus  ·  Кодлол: UTF8'
\qecho '=================================================================='
\qecho ''
\qecho 'Асуулга 1 — Идэвхтэй дансны үлдэгдэл (SELECT / WHERE / ORDER BY)'
\qecho '------------------------------------------------------------------'
SELECT account_number,
       account_type,
       balance,
       currency,
       status
  FROM account
 WHERE customer_id = 1
   AND status = 'Active'
 ORDER BY balance DESC;

\qecho ''
\qecho 'Асуулга 11 — Хэрэглэгч бүрийн хүлээн авагчийн тоо (LEFT JOIN)'
\qecho '------------------------------------------------------------------'
SELECT c.customer_id,
       c.name,
       COUNT(b.beneficiary_id) AS beneficiary_count
  FROM customer c
  LEFT JOIN beneficiaries b ON b.customer_id = c.customer_id
 GROUP BY c.customer_id, c.name
 ORDER BY beneficiary_count DESC, c.name;

\qecho ''
\qecho 'Асуулга 17 — Дансны дунджаас дээш гүйлгээ (корреляцтай дэд асуулга)'
\qecho '------------------------------------------------------------------'
SELECT a.account_number,
       t.trans_date,
       t.trans_type,
       t.amount,
       ROUND((SELECT AVG(t2.amount)
                FROM "transaction" t2
               WHERE t2.account_id = t.account_id), 2) AS account_average
  FROM "transaction" t
  JOIN account a ON a.account_id = t.account_id
 WHERE t.amount > (SELECT AVG(t2.amount)
                     FROM "transaction" t2
                    WHERE t2.account_id = t.account_id)
 ORDER BY t.amount DESC
 LIMIT 8;

\o
