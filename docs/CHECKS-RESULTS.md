<!-- Энэ хэсгийг scripts/run-checks.mjs автоматаар үүсгэнэ. Гараар засах боломжгүй. -->
<!-- 2026-12-09T13:59:18.906Z · 3 шалгалтын багц -->

### 1. Хүснэгт бүрийн ачааллын шалгалт

CREATE TABLE ба жишиг өгөгдлийн дараа хүснэгт бүрт `SELECT` ажиллуулж шалгав (гэрийн даалгаврын шаардлага). Мөрийн тоо, төлөөлөх мөрүүд, баганын бүртгэл гэсэн гурван хэсэгтэй.

Эх файл: `db/verify-tables.sql`

```text
=== 1) Хүснэгт бүрийн мөрийн тоо ===
+------------------------+-----+
|        Хүснэгт         | Мөр |
+------------------------+-----+
| account                |   7 |
| beneficiaries          |   5 |
| bill_payments          |   6 |
| cards                  |   6 |
| customer               |   4 |
| income                 |   9 |
| loan_payments          |   8 |
| loans                  |   4 |
| login_history          |   7 |
| notifications          |   6 |
| savings                |   4 |
| scheduled_payments     |   5 |
| support_tickets        |   3 |
| transaction            |  33 |
| transaction_categories |  10 |
| transfers              |   3 |
+------------------------+-----+
(16 rows)

=== 2) Төлөөлөх хүснэгтүүдээс SELECT * LIMIT 3 ===
--- customer ---
+-------------+-----------------+---------------------+---------------------+-------------+
| customer_id |      name       |        email        | verification_status | has_created |
+-------------+-----------------+---------------------+---------------------+-------------+
|           1 | Батбаяр Дорж    | batbayar@bankbus.mn | Verified            | t           |
|           2 | Сарнай Ганбат   | sarnai@bankbus.mn   | Verified            | t           |
|           3 | Тэмүүлэн Эрдэнэ | temuulen@bankbus.mn | Verified            | t           |
+-------------+-----------------+---------------------+---------------------+-------------+
(3 rows)

--- account ---
+------------+-------------+----------------+--------------+-------------+----------+--------+
| account_id | customer_id | account_number | account_type |   balance   | currency | status |
+------------+-------------+----------------+--------------+-------------+----------+--------+
|          1 |           1 | 5010000001     | Харилцах     |  8460000.00 | MNT      | Active |
|          2 |           1 | 5010000002     | Хадгаламж    | 15150000.00 | MNT      | Active |
|          3 |           1 | 5010000003     | Харилцах     |     1200.50 | USD      | Active |
+------------+-------------+----------------+--------------+-------------+----------+--------+
(3 rows)

--- "transaction" ---
+----------------+------------+------------+------------+---------------+------------------+
| transaction_id | account_id | trans_type |   amount   | balance_after | reference_number |
+----------------+------------+------------+------------+---------------+------------------+
|              1 |          1 | Deposit    | 3000000.00 |    3000000.00 | TX-20260601-0001 |
|              2 |          1 | Deposit    | 2800000.00 |    5800000.00 | TX-20260605-0002 |
|              3 |          1 | Payment    |  900000.00 |    4900000.00 | TX-20260607-0003 |
+----------------+------------+------------+------------+---------------+------------------+
(3 rows)

=== 3) Схемд бүртгэгдсэн хүснэгт ба баганын тоо ===
+------------------------+--------+
|        Хүснэгт         | Багана |
+------------------------+--------+
| account                |      9 |
| beneficiaries          |      6 |
| bill_payments          |      8 |
| cards                  |      7 |
| customer               |      9 |
| income                 |      8 |
| loan_payments          |      7 |
| loans                  |      8 |
| login_history          |      5 |
| notifications          |      6 |
| savings                |      9 |
| scheduled_payments     |      7 |
| support_tickets        |      6 |
| transaction            |     10 |
| transaction_categories |      3 |
| transfers              |      8 |
+------------------------+--------+
(16 rows)
```

### 2. Өгөгдлийн бүрэн бүтэн байдлын шалгалт

Бизнес дүрэм бүрийг зөрчсөн мөрийн тоог гаргана. `0` нь зөрчил байхгүй, өөрөөр хэлбэл дүрэм биелж байна гэсэн үг — хоосон/тэг үр дүн нь алдаа биш.

Эх файл: `db/consistency-checks.sql`

```text
+----+---------------------------------------------------------------+--------+-------+
| №  |                         Бизнес дүрэм                          | Зөрчил | Төлөв |
+----+---------------------------------------------------------------+--------+-------+
|  1 | "transaction".amount > 0                                      |      0 | OK    |
|  2 | transfers / bill_payments / income.amount > 0                 |      0 | OK    |
|  3 | account.balance >= 0                                          |      0 | OK    |
|  4 | "transaction".balance_after >= 0                              |      0 | OK    |
|  5 | loans.remaining_balance <= loans.principal                    |      0 | OK    |
|  6 | savings.saved_amount <= savings.goal_amount                   |      0 | OK    |
|  7 | loan_payments.payment_amount = principal_paid + interest_paid |      0 | OK    |
|  8 | transfers.from_account_id <> transfers.to_account_id          |      0 | OK    |
|  9 | reference_number давхардаагүй (transaction ∪ transfers)       |      0 | OK    |
| 10 | savings.account_id IS NOT NULL OR saved_amount = 0            |      0 | OK    |
+----+---------------------------------------------------------------+--------+-------+
(10 rows)

+---------------+-------------+-------------------------------------+
| Шалгалтын тоо | Нийт зөрчил |               Дүгнэлт               |
+---------------+-------------+-------------------------------------+
|            10 |           0 | PASS — бүх бизнес дүрэм биелж байна |
+---------------+-------------+-------------------------------------+
(1 row)
```

### 3. Индексийн үр нөлөө (EXPLAIN ANALYZE)

`idx_transaction_account_date` индекс байгаа үе, түр хасагдсан үе, албадан ашигласан үеийн гүйцэтгэлийн төлөвлөгөөг харьцуулна.

Эх файл: `db/index-demo.sql`

```text
=== 1) Индекс байгаа үед төлөвлөгч юу сонгосон бэ ===
+----------------------------------------------------------------------------------------------------------------------+
|                                                      QUERY PLAN                                                      |
+----------------------------------------------------------------------------------------------------------------------+
| Limit  (cost=1.42..1.43 rows=1 width=30) (actual time=0.064..0.065 rows=10.00 loops=1)                               |
|   Buffers: shared hit=4                                                                                              |
|   ->  Sort  (cost=1.42..1.43 rows=1 width=30) (actual time=0.061..0.062 rows=10.00 loops=1)                          |
|         Sort Key: trans_date DESC                                                                                    |
|         Sort Method: top-N heapsort  Memory: 26kB                                                                    |
|         Buffers: shared hit=4                                                                                        |
|         ->  Seq Scan on transaction  (cost=0.00..1.41 rows=1 width=30) (actual time=0.021..0.024 rows=21.00 loops=1) |
|               Filter: (account_id = 1)                                                                               |
|               Rows Removed by Filter: 12                                                                             |
|               Buffers: shared hit=1                                                                                  |
| Planning:                                                                                                            |
|   Buffers: shared hit=148                                                                                            |
| Planning Time: 4.066 ms                                                                                              |
| Execution Time: 0.100 ms                                                                                             |
+----------------------------------------------------------------------------------------------------------------------+
(14 rows)

=== 2) Индекс ТҮР хасагдсан үе (ROLLBACK тул буцаж сэргэнэ) ===
BEGIN
DROP INDEX
+----------------------------------------------------------------------------------------------------------------------+
|                                                      QUERY PLAN                                                      |
+----------------------------------------------------------------------------------------------------------------------+
| Limit  (cost=1.42..1.43 rows=1 width=30) (actual time=0.023..0.024 rows=10.00 loops=1)                               |
|   Buffers: shared hit=1                                                                                              |
|   ->  Sort  (cost=1.42..1.43 rows=1 width=30) (actual time=0.022..0.022 rows=10.00 loops=1)                          |
|         Sort Key: trans_date DESC                                                                                    |
|         Sort Method: top-N heapsort  Memory: 26kB                                                                    |
|         Buffers: shared hit=1                                                                                        |
|         ->  Seq Scan on transaction  (cost=0.00..1.41 rows=1 width=30) (actual time=0.010..0.013 rows=21.00 loops=1) |
|               Filter: (account_id = 1)                                                                               |
|               Rows Removed by Filter: 12                                                                             |
|               Buffers: shared hit=1                                                                                  |
| Planning:                                                                                                            |
|   Buffers: shared hit=6                                                                                              |
| Planning Time: 0.670 ms                                                                                              |
| Execution Time: 0.037 ms                                                                                             |
+----------------------------------------------------------------------------------------------------------------------+
(14 rows)

ROLLBACK

=== 3) Индексийг албадан ашиглах (enable_seqscan = off) ===
SET
+-----------------------------------------------------------------------------------------------------------------------------------------------------+
|                                                                     QUERY PLAN                                                                      |
+-----------------------------------------------------------------------------------------------------------------------------------------------------+
| Limit  (cost=0.14..8.16 rows=1 width=30) (actual time=0.013..0.015 rows=10.00 loops=1)                                                              |
|   Buffers: shared hit=2                                                                                                                             |
|   ->  Index Scan using idx_transaction_account_date on transaction  (cost=0.14..8.16 rows=1 width=30) (actual time=0.012..0.013 rows=10.00 loops=1) |
|         Index Cond: (account_id = 1)                                                                                                                |
|         Index Searches: 1                                                                                                                           |
|         Buffers: shared hit=2                                                                                                                       |
| Planning:                                                                                                                                           |
|   Buffers: shared hit=22                                                                                                                            |
| Planning Time: 1.592 ms                                                                                                                             |
| Execution Time: 0.035 ms                                                                                                                            |
+-----------------------------------------------------------------------------------------------------------------------------------------------------+
(10 rows)

RESET

=== 4) "transaction" хүснэгтийн индексүүд ===
+----------------------------------+-----------------------------------------------------------------------------------------------------------+
|              Индекс              |                                               Тодорхойлолт                                                |
+----------------------------------+-----------------------------------------------------------------------------------------------------------+
| idx_transaction_account_date     | CREATE INDEX idx_transaction_account_date ON public.transaction USING btree (account_id, trans_date DESC) |
| idx_transaction_loan             | CREATE INDEX idx_transaction_loan ON public.transaction USING btree (loan_id)                             |
| transaction_pkey                 | CREATE UNIQUE INDEX transaction_pkey ON public.transaction USING btree (transaction_id)                   |
| transaction_reference_number_key | CREATE UNIQUE INDEX transaction_reference_number_key ON public.transaction USING btree (reference_number) |
+----------------------------------+-----------------------------------------------------------------------------------------------------------+
(4 rows)

=== 5) Индексгүй FK багана байна уу (query-д ашиглагдахгүй бол алдагдал) ===
+--------------------+-----------------+--------+
|      Хүснэгт       |    FK багана    | Индекс |
+--------------------+-----------------+--------+
| account            | customer_id     |      1 |
| beneficiaries      | customer_id     |      1 |
| bill_payments      | account_id      |      1 |
| bill_payments      | transaction_id  |      1 |
| cards              | account_id      |      1 |
| income             | account_id      |      1 |
| loan_payments      | loan_id         |      1 |
| loans              | customer_id     |      1 |
| login_history      | customer_id     |      1 |
| savings            | account_id      |      1 |
| scheduled_payments | account_id      |      1 |
| support_tickets    | customer_id     |      1 |
| transaction        | account_id      |      1 |
| transaction        | loan_id         |      1 |
| transfers          | from_account_id |      1 |
| transfers          | to_account_id   |      1 |
| notifications      | customer_id     |      2 |
+--------------------+-----------------+--------+
(17 rows)
```
