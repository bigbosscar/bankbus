-- ============================================================================
-- Bank_bus — SQL асуулгын багц (20 асуулга, 3 шатлал)
-- ----------------------------------------------------------------------------
-- Шатлал 1 (1-6)   : Нэг хүснэгт — SELECT / WHERE / IN / BETWEEN / IS NULL / ORDER BY
-- Шатлал 2 (7-12)  : JOIN, GROUP BY, нэгтгэх функц (COUNT, SUM, AVG, FILTER)
-- Шатлал 3 (13-20) : Дэд асуулга, харагдац (view), цонхны функц, NOT EXISTS / NOT IN
--
-- Ажиллуулах:
--   psql -d bank_bus -f db/queries.sql                       (бүгдийг дараалан)
--   node scripts/run-queries.mjs                             (үр дүнг тайланд бичнэ)
--
-- Асуулга бүр "-- @query n" гэсэн тэмдэглэгээгээр эхэлж, "-- @purpose:" мөрөнд
-- зорилгыг нэг өгүүлбэрээр тайлбарласан. Энэ тэмдэглэгээг scripts/run-queries.mjs
-- уншиж, асуулга тус бүрийг ажиллуулаад үр дүнг docs/PROJECT-REPORT.md-д буулгана.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- ШАТЛАЛ 1 — Нэг хүснэгт дээрх энгийн асуулга
-- ---------------------------------------------------------------------------

-- @query 1
-- @tier 1
-- @title: Идэвхтэй дансны үлдэгдэл
-- @purpose: 1-р хэрэглэгчийн идэвхтэй данснуудыг үлдэгдлээр нь буурах эрэмбээр харуулна.
SELECT account_number,
       account_type,
       balance,
       currency,
       status
  FROM account
 WHERE customer_id = 1
   AND status = 'Active'
 ORDER BY balance DESC;

-- @query 2
-- @tier 1
-- @title: Том дүнтэй гүйлгээ
-- @purpose: 500,000₮ ба түүнээс дээш дүнтэй гүйлгээг огноогоор нь буурах эрэмбээр харуулна.
SELECT transaction_id,
       account_id,
       trans_type,
       amount,
       trans_date,
       description
  FROM "transaction"
 WHERE amount >= 500000
 ORDER BY trans_date DESC
 LIMIT 12;

-- @query 3
-- @tier 1
-- @title: Баталгаажаагүй бүртгэл
-- @purpose: 'Pending' эсвэл 'Rejected' төлөвтэй хэрэглэгчдийг IN оператороор шүүнэ.
SELECT customer_id,
       name,
       email,
       verification_status
  FROM customer
 WHERE verification_status IN ('Pending', 'Rejected')
 ORDER BY customer_id;

-- @query 4
-- @tier 1
-- @title: 15–19% хүүтэй зээл
-- @purpose: Жилийн хүү 15–19% хооронд байгаа зээлүүдийг BETWEEN оператороор олно.
SELECT loan_id,
       customer_id,
       principal,
       interest_rate,
       remaining_balance
  FROM loans
 WHERE interest_rate BETWEEN 15 AND 19
 ORDER BY interest_rate DESC;

-- @query 5
-- @tier 1
-- @title: 2027 онд хүчинтэй карт
-- @purpose: 2027 онд дуусах хугацаатай картуудыг огнооны BETWEEN шүүлтээр харуулна.
SELECT card_id,
       card_number,
       card_type,
       expiry_date,
       status
  FROM cards
 WHERE expiry_date BETWEEN DATE '2027-01-01' AND DATE '2027-12-31'
 ORDER BY expiry_date;

-- @query 6
-- @tier 1
-- @title: Зээлтэй холбоогүй гүйлгээ
-- @purpose: loan_id багана нь NULL (зээлийн төлбөр биш) гүйлгээнүүдийг IS NULL-аар шүүнэ.
SELECT transaction_id,
       account_id,
       trans_type,
       amount,
       trans_date
  FROM "transaction"
 WHERE loan_id IS NULL
 ORDER BY amount DESC
 LIMIT 8;

-- ---------------------------------------------------------------------------
-- ШАТЛАЛ 2 — JOIN ба нэгтгэх функц
-- ---------------------------------------------------------------------------

-- @query 7
-- @tier 2
-- @title: Хэрэглэгчийн валютын нийт үлдэгдэл
-- @purpose: Хэрэглэгч ба дансыг холбож, валют тус бүрийн дансны тоо ба нийт үлдэгдлийг нэгтгэнэ.
SELECT c.name,
       a.currency,
       COUNT(a.account_id)  AS account_count,
       SUM(a.balance)       AS total_balance
  FROM customer c
  JOIN account a ON a.customer_id = c.customer_id
 GROUP BY c.customer_id, c.name, a.currency
 ORDER BY c.name, a.currency;

-- @query 8
-- @tier 2
-- @title: Дансны гүйлгээний ачаалал
-- @purpose: Данс бүрийн гүйлгээний тоо ба нийт дүнг гаргаж, 3-аас олон гүйлгээтэйг HAVING-ээр шүүнэ.
SELECT a.account_number,
       a.account_type,
       a.currency,
       COUNT(t.transaction_id) AS transaction_count,
       SUM(t.amount)           AS total_amount
  FROM account a
  JOIN "transaction" t ON t.account_id = a.account_id
 GROUP BY a.account_id, a.account_number, a.account_type, a.currency
HAVING COUNT(t.transaction_id) >= 3
 ORDER BY transaction_count DESC, total_amount DESC;

-- @query 9
-- @tier 2
-- @title: Төлбөрийн төрлөөр зарлага
-- @purpose: Төлбөрийн төрөл бүрийн төлбөрийн тоо ба нийт дүнг данстай холбож нэгтгэнэ.
SELECT bp.bill_type,
       COUNT(*)          AS payment_count,
       SUM(bp.amount)    AS total_paid
  FROM bill_payments bp
  JOIN account a ON a.account_id = bp.account_id
 GROUP BY bp.bill_type
 ORDER BY total_paid DESC;

-- @query 10
-- @tier 2
-- @title: Зээлийн төлбөрийн нэгтгэл
-- @purpose: Зээл бүрийн төлсөн үндсэн ба хүүгийн дүнг LEFT JOIN-оор нэгтгэж, төлбөргүй зээлийг ч үлдээнэ.
SELECT l.loan_id,
       c.name,
       l.principal,
       l.remaining_balance,
       COALESCE(SUM(p.principal_paid), 0) AS principal_paid,
       COALESCE(SUM(p.interest_paid), 0)  AS interest_paid
  FROM loans l
  JOIN customer c ON c.customer_id = l.customer_id
  LEFT JOIN loan_payments p ON p.loan_id = l.loan_id
 GROUP BY l.loan_id, c.name, l.principal, l.remaining_balance
 ORDER BY l.loan_id;

-- @query 11
-- @tier 2
-- @title: Хэрэглэгч бүрийн хүлээн авагчийн тоо
-- @purpose: LEFT JOIN ашиглаж, хүлээн авагчгүй хэрэглэгчийг ч 0 тоотой мөрөөр гаргана.
SELECT c.customer_id,
       c.name,
       COUNT(b.beneficiary_id) AS beneficiary_count
  FROM customer c
  LEFT JOIN beneficiaries b ON b.customer_id = c.customer_id
 GROUP BY c.customer_id, c.name
 ORDER BY beneficiary_count DESC, c.name;

-- @query 12
-- @tier 2
-- @title: Нэвтрэлтийн амжилт ба алдаа
-- @purpose: login_history-г нэгтгэж, FILTER ашиглан амжилттай ба амжилтгүй нэвтрэлтийг тус тусад нь тоолно.
SELECT c.name,
       COUNT(*) FILTER (WHERE lh.result = 'Success') AS success_count,
       COUNT(*) FILTER (WHERE lh.result = 'Failed')  AS failed_count
  FROM login_history lh
  JOIN customer c ON c.customer_id = lh.customer_id
 GROUP BY c.customer_id, c.name
 ORDER BY success_count DESC;

-- ---------------------------------------------------------------------------
-- ШАТЛАЛ 3 — Дэд асуулга, харагдац, цонхны функц
-- ---------------------------------------------------------------------------

-- @query 13
-- @tier 3
-- @title: Хүлээн авагчгүй хэрэглэгч
-- @purpose: NOT EXISTS ашиглан хүлээн авагчийн бүртгэлгүй хэрэглэгчдийг олно.
SELECT c.customer_id,
       c.name
  FROM customer c
 WHERE NOT EXISTS (
         SELECT 1 FROM beneficiaries b WHERE b.customer_id = c.customer_id
       )
 ORDER BY c.customer_id;

-- @query 14
-- @tier 3
-- @title: Дундаж үлдэгдлээс дээш төгрөгийн данс
-- @purpose: Нэг утга буцаах дэд асуулгаар MNT дансны дундаж үлдэгдлийг бодож, түүнээс дээш дансыг шүүнэ.
SELECT account_number,
       account_type,
       balance,
       currency
  FROM account
 WHERE currency = 'MNT'
   AND balance > (SELECT AVG(balance) FROM account WHERE currency = 'MNT')
 ORDER BY balance DESC;

-- @query 15
-- @tier 3
-- @title: Сарын мөнгөн урсгал (view)
-- @purpose: v_monthly_cashflow харагдацаас сүүлийн 6 сарын орлого, зарлага, цэвэр урсгалыг уншина.
SELECT month,
       inflow,
       outflow,
       net
  FROM v_monthly_cashflow
 ORDER BY month DESC
 LIMIT 6;

-- @query 16
-- @tier 3
-- @title: Хэрэглэгчийн орлогын эрэмбэ
-- @purpose: RANK() цонхны функцээр хэрэглэгчдийг нийт орлогын хэмжээгээр эрэмбэлнэ.
SELECT c.name,
       SUM(i.amount)                                  AS total_income,
       RANK() OVER (ORDER BY SUM(i.amount) DESC)      AS income_rank
  FROM income i
  JOIN account a ON a.account_id = i.account_id
  JOIN customer c ON c.customer_id = a.customer_id
 GROUP BY c.customer_id, c.name
 ORDER BY income_rank;

-- @query 17
-- @tier 3
-- @title: Дансны дунджаас дээш гүйлгээ
-- @purpose: Корреляцтай дэд асуулгаар тухайн дансны дундаж гүйлгээнээс том гүйлгээнүүдийг олно.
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

-- @query 18
-- @tier 3
-- @title: Зээл ба хадгаламж хоёулаатай хэрэглэгч
-- @purpose: Хоёр EXISTS дэд асуулгыг AND-аар холбож, зээлтэй ба хадгаламжтай хэрэглэгчдийг олно.
SELECT c.customer_id,
       c.name
  FROM customer c
 WHERE EXISTS (SELECT 1 FROM loans l WHERE l.customer_id = c.customer_id)
   AND EXISTS (SELECT 1
                 FROM account a
                 JOIN savings s ON s.account_id = a.account_id
                WHERE a.customer_id = c.customer_id)
 ORDER BY c.name;

-- @query 19
-- @tier 3
-- @title: Хэрэглэгчийн нэгдсэн тойм (view)
-- @purpose: v_customer_overview харагдацаас данс, карт, зээл, хадгаламжийн тоог нэг мөрөөр харуулна.
SELECT name,
       account_count,
       total_balance,
       card_count,
       loan_count,
       savings_count
  FROM v_customer_overview
 ORDER BY total_balance DESC;

-- @query 20
-- @tier 3
-- @title: Энэ сард гүйлгээгүй данс
-- @purpose: NOT IN дэд асуулгаар тухайн сард ямар ч гүйлгээ хийгдээгүй дансдыг олно.
SELECT a.account_number,
       a.account_type,
       a.balance,
       a.currency
  FROM account a
 WHERE a.account_id NOT IN (
         SELECT t.account_id
           FROM "transaction" t
          WHERE t.trans_date >= date_trunc('month', CURRENT_DATE)
       )
 ORDER BY a.balance DESC;
