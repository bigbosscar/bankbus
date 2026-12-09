# Банк Бус — Дижитал банкны өгөгдлийн сангийн төсөл

**Хичээл:** MBCS201 — Database
**Төслийн төрөл:** Мини төсөл (ERD → схем → өгөгдөл → асуулга → тайлан)
**Огноо:** 2026-12-09

| Багийн гишүүн | Хариуцсан хэсэг | Хүлээлгэж өгөх файл |
| --- | --- | --- |
| Б.Очирхуяг | ERD, харилцааны кардиналит, реляцийн схем, түлхүүр ба нормчлол | `Bank_bus.pgerd`, `docs/ERD.md` §1–3 |
| М.Ууганцэцэг | `CREATE TABLE`, хязгаарлалт, индекс, харагдац | `db/schema.sql`, `db/indexes.sql`, `db/views.sql` |
| Б.Дагвадорж | Жишиг өгөгдөл, 20 SQL асуулга, ажиллуулж баталгаажуулах | `db/seed.sql`, `db/queries.sql`, `docs/QUERY-RESULTS.md` |
| С.Мөнгөнхүү | Backend API, транзакц ба атомит байдал | `server/src/` |
| Д.Тэмүүлэн | Frontend UI, тайлан, слайд, хамгаалалт | `web/src/`, `docs/PROJECT-REPORT.md`, `docs/SLIDES.md`, `docs/DEFENSE-QA.md` |

> Хуваарилалт нь хамгаалалтын асуултад хариуцах хүрээтэй ижил — гишүүн бүр
> өөрийн хэсгийн шийдвэрийг тайлбарлана. Асуулт-хариултын бэлтгэлийг
> `docs/DEFENSE-QA.md`-ээс үзнэ үү.

---

## 1. Асуудлын тайлбар ба зорилго

Банкны үйл ажиллагаа нь харилцагч, данс, карт, зээл, хадгаламж, гүйлгээ,
төлбөр гэсэн олон биетийн хоорондын харилцааг зөв бүртгэхээс эхэлдэг.
Цаасан дэвтэр эсвэл зөвхөн Excel дээр ажилладаг системд дараах асуудлууд гардаг:

- Нэг гүйлгээ хоёр дансны үлдэгдлийг зэрэг өөрчлөхөд зөрчил үүсдэг.
- Зээлийн төлбөрийн хүү, үндсэн төлбөрийн хуваалт алдагдана.
- Хэн, хэзээ, ямар гүйлгээ хийснийг буцааж хянах боломжгүй.
- Тайлан гаргахын тулд өгөгдлийг гараар нэгтгэх шаардлагатай болдог.

**Зорилго:** Дээрх асуудлыг шийдэх, 16 хүснэгттэй реляцийн өгөгдлийн сан
зохиож, гүйлгээ бүрийг атомит байдлаар бүртгэж, 20 SQL асуулгаар удирдлагын
тайлан гаргах боломжтой болгох.

**Хүрээ:**

- Өгөгдлийн сан: PostgreSQL 19, 16 хүснэгт, 5 харагдац, 19 индекс.
- Backend: Node.js + Express 5 + TypeScript, JWT баталгаажуулалт.
- Frontend: Next.js 16 (App Router) + React 19 + Tailwind CSS 4.
- Ажиллах орчин: `npm run db:setup` → `npm run dev:api` → `npm run dev:web`.

---

## 2. ERD ба реляцийн схем

Бүрэн ER диаграм, кардиналитын хүснэгт, хүснэгт тус бүрийн түлхүүр болон
нормчлолын шалгалтыг **`docs/ERD.md`** файлаас үзнэ үү.

Гол шийдвэрүүд:

1. **16 биет → 16 хүснэгт.** Биет бүр нэг хүснэгт, шинж чанар бүр нэг багана
   болсон. `transaction_categories` нь бие даасан лавлах хүснэгт.
2. **Олон-олон харилцааг холбох хүснэгтээр шийдсэн.** `transfers` нь
   `from_account_id` ба `to_account_id` гэсэн хоёр FK-тэй; `bill_payments` нь
   төлбөрийг үүсгэсэн `"transaction"`-той холбогдоно.
3. **Суррогат анхдагч түлхүүр.** `customer_id`, `account_id` зэрэг
   `serial` түлхүүрүүд тогтвортой; имэйл, утас зэрэг өөрчлөгдөж болох утгыг
   түлхүүр болгоогүй. Имэйл нь `UNIQUE` индексээр кандидат түлхүүр хэвээр.
4. **Кардиналит:** customer 1:N account, account 1:N transaction/cards/
   savings/bill_payments/income/scheduled_payments, loans 1:N loan_payments.
   `savings.account_id` нь `NULL` зөвшөөрдөг тул 0..N.

---

## 3. CREATE TABLE файл ба хязгаарлалт

DDL файлууд:

| Файл | Агуулга |
| --- | --- |
| `db/schema.sql` | 16 хүснэгт, PK / UNIQUE / FK / DEFAULT, DROP → CREATE дараалал |
| `db/indexes.sql` | 5 индекс — `schema.sql`-ийн 14-ийг нөхөж, нийт 19 болгоно (FK багана, хайлт, кандидат түлхүүр) |
| `db/views.sql` | 5 харагдац (`v_customer_overview`, `v_account_turnover`, `v_monthly_cashflow`, `v_savings_progress`, `v_loan_summary`) |
| `db/seed.sql` | Жишиг өгөгдөл (4 харилцагч, 7 данс, 6 карт, 4 зээл, 4 хадгаламж, 33 гүйлгээ, 10 ангилал) |

Хязгаарлалтын жишээ (`db/schema.sql`):

```sql
CREATE TABLE account (
    account_id     serial        NOT NULL,
    customer_id    integer       NOT NULL,
    account_number varchar(30)   NOT NULL,
    account_type   varchar(20)   NOT NULL,
    balance        numeric(14,2) NOT NULL DEFAULT 0.00,
    currency       varchar(3)    NOT NULL DEFAULT 'MNT',
    open_date      date          DEFAULT CURRENT_DATE,
    status         varchar(20)   DEFAULT 'Active',
    CONSTRAINT account_pkey PRIMARY KEY (account_id),
    CONSTRAINT account_account_number_key UNIQUE (account_number),
    CONSTRAINT fk_account_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE RESTRICT
);

CREATE TABLE "transaction" (
    transaction_id   serial      NOT NULL,
    account_id       integer     NOT NULL,
    trans_type       varchar(30) NOT NULL,
    amount           numeric(14,2) NOT NULL,
    balance_after    numeric(14,2) NOT NULL,
    reference_number varchar(50),
    CONSTRAINT transaction_pkey PRIMARY KEY (transaction_id),
    CONSTRAINT transaction_reference_number_key UNIQUE (reference_number),
    CONSTRAINT fk_transaction_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_loan FOREIGN KEY (loan_id)
        REFERENCES loans (loan_id) ON DELETE SET NULL
);
```

**Атомит байдлын баталгаа:** шилжүүлэг, зээлийн төлбөр, төлбөр бүр
`BEGIN … COMMIT` дотор ажиллана. Илгээгч данс `SELECT … FOR UPDATE`-ээр
түгжигдэж, үлдэгдэл хүрэлцэхгүй бол `ROLLBACK` хийнэ
(`server/src/lib/banking.ts`). Ингэснээр үлдэгдэл ба дэвтэрийн мөр
зөрөх боломжгүй.

Өгөгдлийн сан бүтээх:

```bash
node scripts/setup-db.mjs          # schema.sql + seed.sql
psql -d bank_bus -f db/indexes.sql
psql -d bank_bus -f db/views.sql
```

---

## 4. SQL асуулга ба үр дүн

20 асуулгыг гурван шатлалд хуваасан: эхний 6 нь нэг хүснэгтийн энгийн
асуулга, дараагийн 6 нь JOIN ба нэгтгэл, сүүлийн 8 нь дэд асуулга,
харагдац, цонхны функц. Асуулга бүрийг **бодитоор ажиллуулж**, үр дүнг
доорх хүснэгтээр харуулав.

Бүх асуулгыг дахин ажиллуулж, энэ хэсгийг шинэчлэх:

```bash
node scripts/run-queries.mjs
```

<!-- AUTO:QUERIES:START -->

<!-- Энэ хэсгийг scripts/run-queries.mjs автоматаар үүсгэнэ. Гараар засах боломжгүй. -->
<!-- 2026-12-09T13:59:18.505Z · 20 асуулга · 0 алдаа -->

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


<!-- AUTO:QUERIES:END -->

### 4.1 Өгөгдлийн бүрэн бүтэн байдал ба индексийн үр нөлөө

Шаардлагад заасан "жишиг өгөгдөл ачаалсны дараа хүснэгт бүрт SELECT
ажиллуулж шалгах" хэсгийг `db/verify-tables.sql`, "нормчлолын шалгалтыг
төслийнхөө өгөгдөл дээр давтаж ажиллуулах" хэсгийг
`db/consistency-checks.sql`, индексийн үр нөлөөг `db/index-demo.sql` файлаар
гүйцэтгэв. Доорх үр дүн нь мөн автоматаар — `node scripts/run-checks.mjs` —
үүссэн, гараар хуулсан биш.

<!-- AUTO:CHECKS:START -->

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

<!-- AUTO:CHECKS:END -->

### 4.2 psql-ийн бодит гаралт

Дээрх үр дүнг psql-ийн бодит гаралтаар баталгаажуулав.
`db/report-excerpt.sql` файлыг ажиллуулахад гаралт нь `docs/psql-output.txt`-д
шууд бичигдэнэ:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\psql.ps1 -f db\report-excerpt.sql
```

`docs/psql-output.txt` файлын агуулга (өөрчлөлтгүйгээр):

```text
==================================================================
Банк Бус — psql-ийн бодит гаралт (2026-12-09)
Сервер: PostgreSQL 19  ·  Датабааз: bank_bus  ·  Кодлол: UTF8
==================================================================

Асуулга 1 — Идэвхтэй дансны үлдэгдэл (SELECT / WHERE / ORDER BY)
------------------------------------------------------------------
+----------------+--------------+-------------+----------+--------+
| account_number | account_type |   balance   | currency | status |
+----------------+--------------+-------------+----------+--------+
| 5010000002     | Хадгаламж    | 15150000.00 | MNT      | Active |
| 5010000001     | Харилцах     |  8460000.00 | MNT      | Active |
| 5010000003     | Харилцах     |     1200.50 | USD      | Active |
+----------------+--------------+-------------+----------+--------+
(3 rows)


Асуулга 11 — Хэрэглэгч бүрийн хүлээн авагчийн тоо (LEFT JOIN)
------------------------------------------------------------------
+-------------+-----------------+-------------------+
| customer_id |      name       | beneficiary_count |
+-------------+-----------------+-------------------+
|           1 | Батбаяр Дорж    |                 4 |
|           2 | Сарнай Ганбат   |                 1 |
|           4 | Оюунаа Баяр     |                 0 |
|           3 | Тэмүүлэн Эрдэнэ |                 0 |
+-------------+-----------------+-------------------+
(4 rows)


Асуулга 17 — Дансны дунджаас дээш гүйлгээ (корреляцтай дэд асуулга)
------------------------------------------------------------------
+----------------+---------------------+------------+-------------+-----------------+
| account_number |     trans_date      | trans_type |   amount    | account_average |
+----------------+---------------------+------------+-------------+-----------------+
| 5010000002     | 2026-03-01 10:00:00 | Deposit    | 10000000.00 |      5050000.00 |
| 5010000001     | 2026-10-20 09:30:00 | Transfer   |  5000000.00 |      1549523.81 |
| 5010000001     | 2026-11-05 18:08:00 | Deposit    |  3100000.00 |      1549523.81 |
| 5010000001     | 2026-10-05 18:00:00 | Deposit    |  3000000.00 |      1549523.81 |
| 5010000001     | 2026-06-01 09:00:00 | Deposit    |  3000000.00 |      1549523.81 |
| 5010000001     | 2026-09-05 18:02:00 | Deposit    |  2900000.00 |      1549523.81 |
| 5010000001     | 2026-08-05 18:05:00 | Deposit    |  2900000.00 |      1549523.81 |
| 5010000001     | 2026-06-05 18:12:00 | Deposit    |  2800000.00 |      1549523.81 |
+----------------+---------------------+------------+-------------+-----------------+
(8 rows)
```

---

## 5. Дүгнэлт ба сурсан зүйл

1. **Загварын зөв байдал нь асуулгын чанараас өмнө ирдэг.** Анх `customer`
   дотор `account_balance` хадгалах санааг хаяж, үлдэгдлийг `account`
   хүснэгтэд ганц удаа хадгалав. Ингэснээр шинэчлэлийн гажиг (update anomaly)
   арилсан.
2. **Гүйлгээний дэвтэр нь түүхэн баримт.** `balance_after` баганыг тооцоолж
   сэргээх боломжгүй тул зориуд хадгалсан; 6 сарын орлого/зарлагыг
   `LAG()` цонхны функцээр энэ баганаас бодож байна.
3. **Индекс нь FK дээр хэрэгтэй.** PostgreSQL FK-г шалгахдаа `account_id`
   баганаар хайдаг; индексгүй үед холболт бүрд бүтэн хүснэгт уншигдана.
   `EXPLAIN ANALYZE`-аар индекс нэмсний өмнө/дараагийн төлөвлөгөөг
   харьцуулж болно.
4. **`LEFT JOIN` ба `NOT EXISTS` сонголт.** "Хүлээн авагчгүй хэрэглэгч"
   асуулгыг `NOT EXISTS`-ээр бичих нь `NOT IN`-ээс илүү: `NOT IN` нь дэд
   асуулгад `NULL` гарвал бүх үр дүнг хоосолдог.
5. **Асуулга бүрийг ажиллуулах ёстой.** Тайланд оруулсан 20 асуулга бүгд
   `scripts/run-queries.mjs`-ээр автоматаар ажиллаж, үр дүн нь шууд
   тайланд буусан — гараар хуулсан үр дүн биш.

### Хамгаалалтад бэлдсэн асуулт ба хариулт

| Асуулт | Хариулт (товч) |
| --- | --- |
| Анхдагч түлхүүр яагаад `serial` вэ? | Утга хоосон болохгүй, өөрчлөгдөхгүй, мөр бүрд давтагдашгүй. Имэйл/утас өөрчлөгдөж болох тул түлхүүр болгохгүй. |
| Нормчлолыг хаана шалгасан бэ? | `docs/ERD.md` §3: 1NF атом утга, 2NF бүх PK нэг багана, 3NF дамжин хамаарал байхгүй (жишээ: `account` дотор `customer_name` байхгүй). |
| JOIN хэрхэн ажилладаг вэ? | Хоёр хүснэгтийн мөрийг `ON` нөхцлөөр харьцуулж, тохирсон хосуудыг буцаана. `LEFT JOIN` үед зүүн талын мөр заавал үлдэнэ (асуулга 11). |
| Индекс яагаад хэрэгтэй вэ? | FK багана дээр индексгүй бол холболт бүрд бүтэн хүснэгт уншина. `idx_transaction_account_date` нь дансаар + огноогоор шүүхэд ашиглагдана. |
| Хоосон үр дүн алдаа мөн үү? | Үгүй. Асуулга 13 зэрэг `NOT EXISTS` асуулгад хоосон үр дүн нь "тийм биет байхгүй" гэсэн зөв хариулт. |
| Үлдэгдэл буруу болохоос хэрхэн сэргийлсэн бэ? | Transaction дотор `FOR UPDATE` түгжээ, шалгалт, `ROLLBACK`; үлдэгдэл ба `"transaction".balance_after` ижил transaction дотор бичигдэнэ. |

---

## Хавсралт

- `docs/ERD.md` — ER диаграм, кардиналит, реляцийн схем, нормчлол.
- `docs/QUERY-RESULTS.md` — 20 асуулгын ажилласан үр дүн (автоматаар үүссэн).
- `db/queries.sql` — асуулгын эх файл (шатлал тус бүрийн тэмдэглэгээтэй).
- `README.md` — суулгах, ажиллуулах заавар, API жагсаалт.
