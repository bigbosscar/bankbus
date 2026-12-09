-- Bank_bus — харагдацууд (views)
-- Зорилго: олон асуулгад давтагддаг нэгтгэлүүдийг нэг нэрээр хадгалж,
-- тайлангийн асуулгыг богиносгох. Асуулгын 15-17 нь эдгээрийг ашиглана.

-- 1) Хэрэглэгчийн нэгдсэн тойм: данс, карт, зээл, хадгаламжийн тоо.
CREATE OR REPLACE VIEW v_customer_overview AS
SELECT c.customer_id,
       c.name,
       c.email,
       c.verification_status,
       COUNT(DISTINCT a.account_id)                    AS account_count,
       COALESCE(SUM(a.balance), 0)                     AS total_balance,
       (SELECT COUNT(*) FROM cards k
          JOIN account ka ON ka.account_id = k.account_id
         WHERE ka.customer_id = c.customer_id)         AS card_count,
       (SELECT COUNT(*) FROM loans l
         WHERE l.customer_id = c.customer_id)          AS loan_count,
       (SELECT COUNT(*) FROM savings s
          JOIN account sa ON sa.account_id = s.account_id
         WHERE sa.customer_id = c.customer_id)         AS savings_count
  FROM customer c
  LEFT JOIN account a ON a.customer_id = c.customer_id
 GROUP BY c.customer_id, c.name, c.email, c.verification_status;

-- 2) Дансны эргэлт: балансын өөрчлөлтөөр орлого/зарлагыг тооцно.
CREATE OR REPLACE VIEW v_account_turnover AS
WITH ledger AS (
  SELECT t.account_id,
         t.trans_date,
         t.balance_after
           - COALESCE(LAG(t.balance_after) OVER (
               PARTITION BY t.account_id ORDER BY t.trans_date, t.transaction_id
             ), 0) AS delta
    FROM "transaction" t
)
SELECT a.account_id,
       a.account_number,
       a.account_type,
       a.currency,
       COUNT(l.trans_date)                          AS transaction_count,
       COALESCE(SUM(GREATEST(l.delta, 0)), 0)       AS total_inflow,
       COALESCE(SUM(GREATEST(-l.delta, 0)), 0)      AS total_outflow,
       COALESCE(SUM(l.delta), 0)                    AS net_flow,
       MAX(l.trans_date)                            AS last_activity
  FROM account a
  LEFT JOIN ledger l ON l.account_id = a.account_id
 GROUP BY a.account_id, a.account_number, a.account_type, a.currency;

-- 3) Сарын мөнгөн урсгал: сүүлийн 12 сарын орлого ба зарлага.
CREATE OR REPLACE VIEW v_monthly_cashflow AS
WITH ledger AS (
  SELECT t.trans_date,
         t.balance_after
           - COALESCE(LAG(t.balance_after) OVER (
               PARTITION BY t.account_id ORDER BY t.trans_date, t.transaction_id
             ), 0) AS delta
    FROM "transaction" t
)
SELECT to_char(date_trunc('month', trans_date), 'YYYY-MM') AS month,
       COALESCE(SUM(GREATEST(delta, 0)), 0)                AS inflow,
       COALESCE(SUM(GREATEST(-delta, 0)), 0)               AS outflow,
       COALESCE(SUM(delta), 0)                             AS net
  FROM ledger
 WHERE trans_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '11 months'
 GROUP BY 1;

-- 4) Хадгаламжийн зорилтын гүйцэтгэл.
CREATE OR REPLACE VIEW v_savings_progress AS
SELECT s.savings_id,
       c.name                                  AS customer_name,
       a.account_number,
       s.saved_amount,
       s.goal_amount,
       s.interest_rate,
       ROUND(s.saved_amount / NULLIF(s.goal_amount, 0) * 100, 1) AS progress_percent,
       s.maturity_date,
       s.status
  FROM savings s
  JOIN account a ON a.account_id = s.account_id
  JOIN customer c ON c.customer_id = a.customer_id;

-- 5) Зээлийн товч мэдээлэл: төлсөн үндсэн/хүү, үлдэгдэл.
CREATE OR REPLACE VIEW v_loan_summary AS
SELECT l.loan_id,
       c.name                                             AS customer_name,
       l.principal,
       l.interest_rate,
       l.term_months,
       l.remaining_balance,
       ROUND(l.principal - l.remaining_balance, 2)        AS principal_paid,
       COALESCE(SUM(p.interest_paid), 0)                  AS interest_paid,
       COUNT(p.loan_payment_id)                           AS payment_count,
       MAX(p.payment_date)                                AS last_payment_date,
       l.status
  FROM loans l
  JOIN customer c ON c.customer_id = l.customer_id
  LEFT JOIN loan_payments p ON p.loan_id = l.loan_id
 GROUP BY l.loan_id, c.name, l.principal, l.interest_rate, l.term_months,
          l.remaining_balance, l.status;
