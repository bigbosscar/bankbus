<!-- Энэ хэсгийг scripts/run-queries.mjs автоматаар үүсгэнэ. Гараар засах боломжгүй. -->
<!-- 2026-12-09T06:32:06.446Z · 20 асуулга · 0 алдаа -->

### Шатлал 1 — Нэг хүснэгт (SELECT / WHERE / IN / BETWEEN / IS NULL / ORDER BY)

#### Асуулга 1. Идэвхтэй дансны үлдэгдэл

**Зорилго:** 1-р хэрэглэгчийн идэвхтэй данснуудыг үлдэгдлээр нь буурах эрэмбээр харуулна.

```sql
SELECT account_number,
       account_type,
       balance,
       currency,
       status
  FROM account
 WHERE customer_id = 1
   AND status = 'Active'
 ORDER BY balance DESC;
```

**Үр дүн (3 мөр):**

| account_number | account_type | balance | currency | status |
| --- | --- | --- | --- | --- |
| 5010000002 | Хадгаламж | 15150000.00 | MNT | Active |
| 5010000001 | Харилцах | 8460000.00 | MNT | Active |
| 5010000003 | Харилцах | 1200.50 | USD | Active |

#### Асуулга 2. Том дүнтэй гүйлгээ

**Зорилго:** 500,000₮ ба түүнээс дээш дүнтэй гүйлгээг огноогоор нь буурах эрэмбээр харуулна.

```sql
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
```

**Үр дүн (12 мөр):**

| transaction_id | account_id | trans_type | amount | trans_date | description |
| --- | --- | --- | --- | --- | --- |
| 17 | 1 | Payment | 900000.00 | 2026-11-07 12:00:00 | Орон сууцны түрээс |
| 16 | 1 | Deposit | 3100000.00 | 2026-11-05 18:08:00 | Цалин — Монгол Банк |
| 24 | 2 | Transfer | 5000000.00 | 2026-10-20 09:30:00 | Харилцах данснаас шилжүүлэг |
| 15 | 1 | Transfer | 5000000.00 | 2026-10-20 09:30:00 | Хадгаламж руу шилжүүлэг |
| 14 | 1 | Payment | 900000.00 | 2026-10-07 12:35:00 | Орон сууцны түрээс |
| 13 | 1 | Deposit | 3000000.00 | 2026-10-05 18:00:00 | Цалин — Монгол Банк |
| 29 | 5 | Deposit | 780000.00 | 2026-10-01 09:00:00 | Цалин |
| 30 | 7 | Deposit | 9300000.00 | 2026-09-15 10:00:00 | Цалин — Эрдэнэт ҮЙЛ |
| 12 | 1 | Payment | 900000.00 | 2026-09-07 12:25:00 | Орон сууцны түрээс |
| 11 | 1 | Deposit | 2900000.00 | 2026-09-05 18:02:00 | Цалин — Монгол Банк |
| _… нийт 12 мөр, эхний 10-г харуулав_ | | | | | |

#### Асуулга 3. Баталгаажаагүй бүртгэл

**Зорилго:** 'Pending' эсвэл 'Rejected' төлөвтэй хэрэглэгчдийг IN оператороор шүүнэ.

```sql
SELECT customer_id,
       name,
       email,
       verification_status
  FROM customer
 WHERE verification_status IN ('Pending', 'Rejected')
 ORDER BY customer_id;
```

**Үр дүн (1 мөр):**

| customer_id | name | email | verification_status |
| --- | --- | --- | --- |
| 4 | Оюунаа Баяр | oyunaa@bankbus.mn | Pending |

#### Асуулга 4. 15–19% хүүтэй зээл

**Зорилго:** Жилийн хүү 15–19% хооронд байгаа зээлүүдийг BETWEEN оператороор олно.

```sql
SELECT loan_id,
       customer_id,
       principal,
       interest_rate,
       remaining_balance
  FROM loans
 WHERE interest_rate BETWEEN 15 AND 19
 ORDER BY interest_rate DESC;
```

**Үр дүн (3 мөр):**

| loan_id | customer_id | principal | interest_rate | remaining_balance |
| --- | --- | --- | --- | --- |
| 2 | 2 | 8000000.00 | 18.00 | 3200000.00 |
| 4 | 4 | 15000000.00 | 17.80 | 15000000.00 |
| 1 | 1 | 20000000.00 | 16.50 | 12450000.00 |

#### Асуулга 5. 2027 онд хүчинтэй карт

**Зорилго:** 2027 онд дуусах хугацаатай картуудыг огнооны BETWEEN шүүлтээр харуулна.

```sql
SELECT card_id,
       card_number,
       card_type,
       expiry_date,
       status
  FROM cards
 WHERE expiry_date BETWEEN DATE '2027-01-01' AND DATE '2027-12-31'
 ORDER BY expiry_date;
```

**Үр дүн (2 мөр):**

| card_id | card_number | card_type | expiry_date | status |
| --- | --- | --- | --- | --- |
| 3 | 4539 1200 4455 3311 | Visa Debit | 2027-04-30 | Active |
| 2 | 5413 3354 1122 9087 | Mastercard | 2027-11-30 | Active |

#### Асуулга 6. Зээлтэй холбоогүй гүйлгээ

**Зорилго:** loan_id багана нь NULL (зээлийн төлбөр биш) гүйлгээнүүдийг IS NULL-аар шүүнэ.

```sql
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
```

**Үр дүн (8 мөр):**

| transaction_id | account_id | trans_type | amount | trans_date |
| --- | --- | --- | --- | --- |
| 22 | 2 | Deposit | 10000000.00 | 2026-03-01 10:00:00 |
| 30 | 7 | Deposit | 9300000.00 | 2026-09-15 10:00:00 |
| 15 | 1 | Transfer | 5000000.00 | 2026-10-20 09:30:00 |
| 24 | 2 | Transfer | 5000000.00 | 2026-10-20 09:30:00 |
| 16 | 1 | Deposit | 3100000.00 | 2026-11-05 18:08:00 |
| 1 | 1 | Deposit | 3000000.00 | 2026-06-01 09:00:00 |
| 13 | 1 | Deposit | 3000000.00 | 2026-10-05 18:00:00 |
| 11 | 1 | Deposit | 2900000.00 | 2026-09-05 18:02:00 |

#### Асуулга 7. Хэрэглэгчийн валютын нийт үлдэгдэл

**Зорилго:** Хэрэглэгч ба дансыг холбож, валют тус бүрийн дансны тоо ба нийт үлдэгдлийг нэгтгэнэ.

```sql
SELECT c.name,
       a.currency,
       COUNT(a.account_id)  AS account_count,
       SUM(a.balance)       AS total_balance
  FROM customer c
  JOIN account a ON a.customer_id = c.customer_id
 GROUP BY c.customer_id, c.name, a.currency
 ORDER BY c.name, a.currency;
```

**Үр дүн (5 мөр):**

| name | currency | account_count | total_balance |
| --- | --- | --- | --- |
| Батбаяр Дорж | MNT | 2 | 23610000.00 |
| Батбаяр Дорж | USD | 1 | 1200.50 |
| Оюунаа Баяр | MNT | 1 | 9300000.00 |
| Сарнай Ганбат | MNT | 1 | 1975000.00 |
| Тэмүүлэн Эрдэнэ | MNT | 2 | 5900000.00 |

#### Асуулга 8. Дансны гүйлгээний ачаалал

**Зорилго:** Данс бүрийн гүйлгээний тоо ба нийт дүнг гаргаж, 3-аас олон гүйлгээтэйг HAVING-ээр шүүнэ.

```sql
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
```

**Үр дүн (3 мөр):**

| account_number | account_type | currency | transaction_count | total_amount |
| --- | --- | --- | --- | --- |
| 5010000001 | Харилцах | MNT | 21 | 32540000.00 |
| 5020000001 | Харилцах | MNT | 4 | 2325000.00 |
| 5010000002 | Хадгаламж | MNT | 3 | 15150000.00 |

#### Асуулга 9. Төлбөрийн төрлөөр зарлага

**Зорилго:** Төлбөрийн төрөл бүрийн төлбөрийн тоо ба нийт дүнг данстай холбож нэгтгэнэ.

```sql
SELECT bp.bill_type,
       COUNT(*)          AS payment_count,
       SUM(bp.amount)    AS total_paid
  FROM bill_payments bp
  JOIN account a ON a.account_id = bp.account_id
 GROUP BY bp.bill_type
 ORDER BY total_paid DESC;
```

**Үр дүн (6 мөр):**

| bill_type | payment_count | total_paid |
| --- | --- | --- |
| Даатгал | 1 | 320000.00 |
| Ус | 1 | 130000.00 |
| Цахилгаан | 1 | 95000.00 |
| Интернет | 1 | 89000.00 |
| Телевиз | 1 | 55000.00 |
| Гар утас | 1 | 45000.00 |

#### Асуулга 10. Зээлийн төлбөрийн нэгтгэл

**Зорилго:** Зээл бүрийн төлсөн үндсэн ба хүүгийн дүнг LEFT JOIN-оор нэгтгэж, төлбөргүй зээлийг ч үлдээнэ.

```sql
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
```

**Үр дүн (4 мөр):**

| loan_id | name | principal | remaining_balance | principal_paid | interest_paid |
| --- | --- | --- | --- | --- | --- |
| 1 | Батбаяр Дорж | 20000000.00 | 12450000.00 | 2716900.00 | 1558100.00 |
| 2 | Сарнай Ганбат | 8000000.00 | 3200000.00 | 280000.00 | 120000.00 |
| 3 | Тэмүүлэн Эрдэнэ | 45000000.00 | 31500000.00 | 517500.00 | 532500.00 |
| 4 | Оюунаа Баяр | 15000000.00 | 15000000.00 | 0 | 0 |

#### Асуулга 11. Хэрэглэгч бүрийн хүлээн авагчийн тоо

**Зорилго:** LEFT JOIN ашиглаж, хүлээн авагчгүй хэрэглэгчийг ч 0 тоотой мөрөөр гаргана.

```sql
SELECT c.customer_id,
       c.name,
       COUNT(b.beneficiary_id) AS beneficiary_count
  FROM customer c
  LEFT JOIN beneficiaries b ON b.customer_id = c.customer_id
 GROUP BY c.customer_id, c.name
 ORDER BY beneficiary_count DESC, c.name;
```

**Үр дүн (4 мөр):**

| customer_id | name | beneficiary_count |
| --- | --- | --- |
| 1 | Батбаяр Дорж | 4 |
| 2 | Сарнай Ганбат | 1 |
| 4 | Оюунаа Баяр | 0 |
| 3 | Тэмүүлэн Эрдэнэ | 0 |

#### Асуулга 12. Нэвтрэлтийн амжилт ба алдаа

**Зорилго:** login_history-г нэгтгэж, FILTER ашиглан амжилттай ба амжилтгүй нэвтрэлтийг тус тусад нь тоолно.

```sql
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
```

**Үр дүн (3 мөр):**

| name | success_count | failed_count |
| --- | --- | --- |
| Батбаяр Дорж | 4 | 1 |
| Сарнай Ганбат | 1 | 0 |
| Тэмүүлэн Эрдэнэ | 1 | 0 |

#### Асуулга 13. Хүлээн авагчгүй хэрэглэгч

**Зорилго:** NOT EXISTS ашиглан хүлээн авагчийн бүртгэлгүй хэрэглэгчдийг олно.

```sql
SELECT c.customer_id,
       c.name
  FROM customer c
 WHERE NOT EXISTS (
         SELECT 1 FROM beneficiaries b WHERE b.customer_id = c.customer_id
       )
 ORDER BY c.customer_id;
```

**Үр дүн (2 мөр):**

| customer_id | name |
| --- | --- |
| 3 | Тэмүүлэн Эрдэнэ |
| 4 | Оюунаа Баяр |

#### Асуулга 14. Дундаж үлдэгдлээс дээш төгрөгийн данс

**Зорилго:** Нэг утга буцаах дэд асуулгаар MNT дансны дундаж үлдэгдлийг бодож, түүнээс дээш дансыг шүүнэ.

```sql
SELECT account_number,
       account_type,
       balance,
       currency
  FROM account
 WHERE currency = 'MNT'
   AND balance > (SELECT AVG(balance) FROM account WHERE currency = 'MNT')
 ORDER BY balance DESC;
```

**Үр дүн (3 мөр):**

| account_number | account_type | balance | currency |
| --- | --- | --- | --- |
| 5010000002 | Хадгаламж | 15150000.00 | MNT |
| 5040000001 | Харилцах | 9300000.00 | MNT |
| 5010000001 | Харилцах | 8460000.00 | MNT |

#### Асуулга 15. Сарын мөнгөн урсгал (view)

**Зорилго:** v_monthly_cashflow харагдацаас сүүлийн 6 сарын орлого, зарлага, цэвэр урсгалыг уншина.

```sql
SELECT month,
       inflow,
       outflow,
       net
  FROM v_monthly_cashflow
 ORDER BY month DESC
 LIMIT 6;
```

**Үр дүн (6 мөр):**

| month | inflow | outflow | net |
| --- | --- | --- | --- |
| 2026-11 | 3745000.00 | 2225000.00 | 1520000.00 |
| 2026-10 | 8780000.00 | 5900000.00 | 2880000.00 |
| 2026-09 | 12200200.50 | 900000.00 | 11300200.50 |
| 2026-08 | 2900000.00 | 900000.00 | 2000000.00 |
| 2026-07 | 2950000.00 | 1110000.00 | 1840000.00 |
| 2026-06 | 5800000.00 | 1180000.00 | 4620000.00 |

#### Асуулга 16. Хэрэглэгчийн орлогын эрэмбэ

**Зорилго:** RANK() цонхны функцээр хэрэглэгчдийг нийт орлогын хэмжээгээр эрэмбэлнэ.

```sql
SELECT c.name,
       SUM(i.amount)                                  AS total_income,
       RANK() OVER (ORDER BY SUM(i.amount) DESC)      AS income_rank
  FROM income i
  JOIN account a ON a.account_id = i.account_id
  JOIN customer c ON c.customer_id = a.customer_id
 GROUP BY c.customer_id, c.name
 ORDER BY income_rank;
```

**Үр дүн (2 мөр):**

| name | total_income | income_rank |
| --- | --- | --- |
| Батбаяр Дорж | 18100000.00 | 1 |
| Тэмүүлэн Эрдэнэ | 780000.00 | 2 |

#### Асуулга 17. Дансны дунджаас дээш гүйлгээ

**Зорилго:** Корреляцтай дэд асуулгаар тухайн дансны дундаж гүйлгээнээс том гүйлгээнүүдийг олно.

```sql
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
```

**Үр дүн (8 мөр):**

| account_number | trans_date | trans_type | amount | account_average |
| --- | --- | --- | --- | --- |
| 5010000002 | 2026-03-01 10:00:00 | Deposit | 10000000.00 | 5050000.00 |
| 5010000001 | 2026-10-20 09:30:00 | Transfer | 5000000.00 | 1549523.81 |
| 5010000001 | 2026-11-05 18:08:00 | Deposit | 3100000.00 | 1549523.81 |
| 5010000001 | 2026-10-05 18:00:00 | Deposit | 3000000.00 | 1549523.81 |
| 5010000001 | 2026-06-01 09:00:00 | Deposit | 3000000.00 | 1549523.81 |
| 5010000001 | 2026-09-05 18:02:00 | Deposit | 2900000.00 | 1549523.81 |
| 5010000001 | 2026-08-05 18:05:00 | Deposit | 2900000.00 | 1549523.81 |
| 5010000001 | 2026-06-05 18:12:00 | Deposit | 2800000.00 | 1549523.81 |

#### Асуулга 18. Зээл ба хадгаламж хоёулаатай хэрэглэгч

**Зорилго:** Хоёр EXISTS дэд асуулгыг AND-аар холбож, зээлтэй ба хадгаламжтай хэрэглэгчдийг олно.

```sql
SELECT c.customer_id,
       c.name
  FROM customer c
 WHERE EXISTS (SELECT 1 FROM loans l WHERE l.customer_id = c.customer_id)
   AND EXISTS (SELECT 1
                 FROM account a
                 JOIN savings s ON s.account_id = a.account_id
                WHERE a.customer_id = c.customer_id)
 ORDER BY c.name;
```

**Үр дүн (3 мөр):**

| customer_id | name |
| --- | --- |
| 1 | Батбаяр Дорж |
| 4 | Оюунаа Баяр |
| 3 | Тэмүүлэн Эрдэнэ |

#### Асуулга 19. Хэрэглэгчийн нэгдсэн тойм (view)

**Зорилго:** v_customer_overview харагдацаас данс, карт, зээл, хадгаламжийн тоог нэг мөрөөр харуулна.

```sql
SELECT name,
       account_count,
       total_balance,
       card_count,
       loan_count,
       savings_count
  FROM v_customer_overview
 ORDER BY total_balance DESC;
```

**Үр дүн (4 мөр):**

| name | account_count | total_balance | card_count | loan_count | savings_count |
| --- | --- | --- | --- | --- | --- |
| Батбаяр Дорж | 3 | 23611200.50 | 3 | 1 | 2 |
| Оюунаа Баяр | 1 | 9300000.00 | 1 | 1 | 1 |
| Тэмүүлэн Эрдэнэ | 2 | 5900000.00 | 1 | 1 | 1 |
| Сарнай Ганбат | 1 | 1975000.00 | 1 | 1 | 0 |

#### Асуулга 20. Энэ сард гүйлгээгүй данс

**Зорилго:** NOT IN дэд асуулгаар тухайн сард ямар ч гүйлгээ хийгдээгүй дансдыг олно.

```sql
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
```

**Үр дүн (7 мөр):**

| account_number | account_type | balance | currency |
| --- | --- | --- | --- |
| 5010000002 | Хадгаламж | 15150000.00 | MNT |
| 5040000001 | Харилцах | 9300000.00 | MNT |
| 5010000001 | Харилцах | 8460000.00 | MNT |
| 5030000002 | Хадгаламж | 5000000.00 | MNT |
| 5020000001 | Харилцах | 1975000.00 | MNT |
| 5030000001 | Харилцах | 900000.00 | MNT |
| 5010000003 | Харилцах | 1200.50 | USD |

