# Банк Бус — Fullstack дижитал банк

`Bank_bus.pgerd` (pgModeler) файлын 16 хүснэгтэд тулгуурласан бүрэн ажиллагаатай
дижитал банкны апп.

| Хэсэг | Технологи |
| --- | --- |
| Backend | Node.js + Express 5 + TypeScript (`server/`) |
| Database | PostgreSQL 14+ (19 дээр шалгасан) — `db/schema.sql` (pgModeler-ээс үүсгэсэн), `db/seed.sql` |
| Frontend | Next.js 16 (App Router) + React 19 + Tailwind CSS 4 + shadcn/ui (`web/`) |
| Auth | JWT (Bearer token, `localStorage`) + bcrypt |

---

## 1. Хурдан эхлэх

**Шаардлага:** Node.js 20+ ба PostgreSQL 14+ (дурын хувилбар).
PostgreSQL-ийг `PATH`-д нэмэх, эсвэл `PG_BIN`-ээр зааж өгнө.

```powershell
# 1) Хамаарлуудыг суулгах
npm run install:all

# 2) Локал Postgres эхлүүлэх — кластер байхгүй бол өөрөө үүсгэнэ
npm run db:start

# 3) Схем + жишиг өгөгдөл + индекс + харагдац ачаалах
npm run db:setup

# 4) API (http://localhost:4000) болон Web (http://localhost:3000)
npm run dev:api
npm run dev:web
```

Хэрэгтэй командууд:

| Команд | Үйлдэл |
| --- | --- |
| `npm run db:start` | Кластер эхлүүлэх (эхний удаад `initdb` хийнэ) |
| `npm run db:status` | Кластер, порт, хувилбарын төлөв |
| `npm run db:psql` | psql бүрхүүл нээх — `PATH` тохируулах шаардлагагүй |
| `powershell -File scripts\psql.ps1` | psql-ийг UTF-8 кодлолоор нээх (кирилл үсэг зөв харагдана) |
| `npm run db:stop` | Зогсоох |
| `npm run db:reset` | Кластерыг устгаж шинээр үүсгэх |
| `npm run stop` | Web, API, Postgres-ыг бүгдийг зогсоох |
| `npm run db:setup` | Схем + өгөгдөл ачаалах (дарж бичнэ) |
| `npm run db:queries` | 20 асуулгыг ажиллуулж тайланд буулгах |
| `npm run db:checks` | Бүрэн бүтэн байдал + индексийн шалгалтыг ажиллуулах |

> Энэ машинд `npm` (npm.ps1)-ийг PowerShell-ийн execution policy блоклодог тул
> шаардлагатай бол `npm.cmd` эсвэл `cmd /c npm ...` ашиглана.

### Өөр компьютер дээр ажиллуулах

Скриптүүд нь `psql`, `pg_ctl`, `initdb`-г дараах дарааллаар өөрөө хайна —
аль нэг нь таарвал гараар тохируулах шаардлагагүй:

1. `PG_BIN` (эсвэл `PSQL_PATH`) орчны хувьсагч
2. `PATH` дээрх `psql` / `pg_ctl`
3. Нийтлэг суулгацын фолдерууд — `C:\Program Files\PostgreSQL\*`,
   `/opt/homebrew/opt/postgresql@*`, `/usr/lib/postgresql/*`, …

Тиймээс Windows, macOS, Linux дээр ижил команд ажиллана.

| Нөхцөл | Юу хийх вэ |
| --- | --- |
| PostgreSQL `PATH`-д байхгүй | `$env:PG_BIN = "C:\Program Files\PostgreSQL\16\bin"` (эсвэл `export PG_BIN=...`) |
| Өөрийн Postgres аль хэдийн 5432 дээр ажиллаж байгаа | `db:start` алгасаад `server/.env` дотор `DATABASE_URL`-ийг өөрийн сервер рүү заана |
| Өөр порт/фолдер хэрэгтэй | `npm run db:start -- --port 5434 --data-dir D:\my-pgdata` |
| Хуучин кластер хувилбар таарахгүй | `npm run db:reset` |
| `.ps1` файлууд | Зөвхөн Windows-ийн wrapper — бодит логик `scripts/db.mjs` дотор |

Демо өгөгдлийн дараа `docs/QUERY-RESULTS.md` ба `docs/PROJECT-REPORT.md` §4-ийг
`npm run db:queries` дахин үүсгэнэ.

### Демо нэвтрэх мэдээлэл

| Имэйл | Нууц үг | Тайлбар |
| --- | --- | --- |
| `batbayar@bankbus.mn` | `Password123!` | Үндсэн демо хэрэглэгч (3 данс, карт, зээл, хадгаламж) |
| `sarnai@bankbus.mn` | `Password123!` | Хоёр дахь хэрэглэгч (шилжүүлэг хүлээн авсан) |
| `temuulen@bankbus.mn` | `Password123!` | Гурав дахь хэрэглэгч |
| `oyunaa@bankbus.mn` | `Password123!` | Шинэ бүртгэл (Pending) |

---

## 2. Фолдерын бүтэц

```
Bankbus/
├─ Bank_bus.pgerd          # pgModeler-ийн эх диаграм
├─ db/
│  ├─ schema.sql           # 16 хүснэгт, PK/UQ/FK, индексүүд
│  ├─ seed.sql             # Монгол демо өгөгдөл (pgcrypto crypt() ашиглана)
│  ├─ indexes.sql          # 5 нэмэлт индекс (кандидат түлхүүр, хэсэгчилсэн)
│  ├─ views.sql            # 5 харагдац (тойм, эргэлт, мөнгөн урсгал…)
│  ├─ queries.sql          # 20 SQL асуулга, 3 шатлалд
│  ├─ verify-tables.sql    # Хүснэгт бүрт SELECT (ачааллын шалгалт)
│  ├─ consistency-checks.sql  # 10 бизнес дүрмийн шалгалт (0 = зөрчилгүй)
│  ├─ index-demo.sql       # индекс байгаа/байхгүй үеийн EXPLAIN ANALYZE
│  └─ report-excerpt.sql   # §4-ийн гурван асуултыг docs/psql-output.txt-д бичнэ
├─ docs/
│  ├─ ERD.md               # ER диаграм, кардиналит, реляцийн схем
│  ├─ PROJECT-REPORT.md    # Бие даалтын тайлан (5 хэсэг)
│  ├─ QUERY-RESULTS.md     # Асуулгын ажилласан үр дүн (автомат)
│  ├─ CHECKS-RESULTS.md    # Бүрэн бүтэн байдал ба индексийн шалгалт (автомат)
│  ├─ DEFENSE-QA.md        # Хамгаалалтын бэлтгэл (гишүүн тус бүрийн асуулт-хариулт)
│  ├─ psql-output.txt      # psql-ийн бодит гаралт (§4.2-т оруулсан)
│  └─ SLIDES.md            # 10 минутын илтгэлийн төлөвлөгөө
├─ server/                 # Express + TypeScript API
│  ├─ src/index.ts         # app, middleware, error handler
│  ├─ src/db.ts            # pg pool, transaction helper
│  ├─ src/lib/             # auth, banking (debit/credit/notify), http
│  └─ src/routes/          # auth, dashboard, accounts, transactions, ...
├─ web/                    # Next.js App Router + Tailwind
│  ├─ src/app/(app)/       # нэвтэрсэн хэрэглэгчийн хуудсууд
│  ├─ src/components/      # AppShell, StatCard, ui компонентууд
│  └─ src/lib/             # api client, types, format, hooks
└─ scripts/                # db.mjs (start/stop/status/reset/stop-all),
                           # lib/pg.mjs (psql/pg_ctl хайлт),
                           # setup-db.mjs, run-queries.mjs,
                           # *.ps1 — Windows wrapper-үүд
```

---

## 3. Датабаазын схем (16 хүснэгт)

```
customer ──┬── account ──┬── cards
           │             ├── "transaction" ── loan_payments (loan_id)
           │             ├── transfers (from/to)
           │             ├── bill_payments ── "transaction"
           │             ├── income
           │             ├── savings
           │             └── scheduled_payments
           ├── loans
           ├── beneficiaries
           ├── notifications
           ├── support_tickets
           └── login_history

transaction_categories (бие даасан лавлах)
```

| Хүснэгт | Гол талбар | Тэмдэглэл |
| --- | --- | --- |
| `customer` | `password_hash`, `verification_status` | bcrypt hash, `Pending`/`Verified` |
| `account` | `account_number` (UNIQUE), `balance numeric(14,2)` | Харилцах/Хадгаламж/Зээлийн |
| `cards` | `card_number`, `expiry_date` | Luhn-тэй дугаар үүсгэнэ |
| `loans` / `loan_payments` | `remaining_balance`, `principal_paid`, `interest_paid` | Хүү/үндсэн төлбөр хуваагдана |
| `savings` | `saved_amount`, `goal_amount`, `interest_rate` | Зорилгот хадгаламж |
| `"transaction"` | `trans_type`, `balance_after`, `reference_number` | Гүйлгээний дэвтэр |
| `transfers` | `from_account_id`, `to_account_id` | Данс хоорондын шилжүүлэг |
| `beneficiaries` | `beneficiary_name`, `account_number`, `bank_name` | Байнгын хүлээн авагч |
| `bill_payments` | `bill_type`, `provider_name` | Төлбөр + гүйлгээний холбоос |
| `income` | `income_type`, `source_name` | Орлогын бүртгэл |
| `scheduled_payments` | `frequency`, `scheduled_date`, `status` | Давтамжтай төлбөр |
| `notifications` | `notification_type`, `is_read` | Бүх үйлдэл мэдэгдэл үүсгэнэ |
| `support_tickets` | `subject`, `message`, `status` | Тусламжийн хүсэлт |
| `login_history` | `result`, `device_info` | Нэвтрэлтийн аудит |
| `transaction_categories` | `category_name` (UNIQUE) | Ангиллын лавлах |

---

## 4. API (http://localhost:4000)

Бүх endpoint `Authorization: Bearer <JWT>` шаардана (auth-аас бусад).

### Auth
| Method | Path | Тайлбар |
| --- | --- | --- |
| POST | `/api/auth/register` | Бүртгэл + автомат Харилцах данс |
| POST | `/api/auth/login` | JWT буцаана, `login_history` бичнэ |
| GET | `/api/auth/me` | Профайл |
| PATCH | `/api/auth/me` | Профайл засах |
| PATCH | `/api/auth/me/password` | Нууц үг солих |
| GET | `/api/auth/login-history` | Нэвтрэлтийн түүх |

### Банкны үйлдэл
| Method | Path | Тайлбар |
| --- | --- | --- |
| GET | `/api/dashboard` | Нэгтгэсэн статистик (6 сарын урсгал, зарлагын ангилал, товлосон төлбөр) |
| GET/POST | `/api/accounts` | Дансны жагсаалт / шинэ данс |
| GET | `/api/accounts/summary` | Валютын нийлбэр, сарын урсгал |
| GET | `/api/accounts/:id` · `/stats` | Дэлгэрэнгүй, статистик |
| PATCH | `/api/accounts/:id` | Төлөв (Active/Frozen/Closed) |
| GET | `/api/transactions` | Шүүлт: `accountId`, `type`, `from`, `to`, `q`, `limit`, `offset` |
| GET | `/api/transactions/summary` | Сарын орлого/зарлага, төрлөөр |
| GET/POST | `/api/transfers` | Шилжүүлэг (атомит: 2 данс + 2 гүйлгээ + мэдэгдэл) |
| GET/POST | `/api/cards`, PATCH/DELETE `/api/cards/:id` | Карт |
| GET/POST | `/api/loans`, POST `/api/loans/:id/payments` | Зээл, төлбөр |
| GET/POST | `/api/savings`, POST `/api/savings/:id/deposit|withdraw` | Хадгаламж |
| GET/POST/PATCH/DELETE | `/api/beneficiaries` | Хүлээн авагч |
| GET/POST | `/api/bills` | Төлбөр төлөх |
| GET/POST | `/api/incomes` | Орлого бүртгэх |
| GET/POST | `/api/scheduled-payments`, PATCH/DELETE `/:id`, POST `/:id/execute` | Товлосон төлбөр |
| GET | `/api/notifications`, PATCH `/:id/read`, POST `/read-all`, DELETE `/:id` | Мэдэгдэл |
| GET/POST/PATCH | `/api/support-tickets` | Тусламж |
| GET | `/api/meta/transaction-categories` | Ангиллын лавлах |
| GET | `/api/health` | DB холболтын шалгалт |

### Бизнес дүрэм
- Бүх мөнгөн гүйлгээ PostgreSQL transaction дотор: үлдэгдэл шинэчлэх + `"transaction"` бичих + мэдэгдэл үүсгэх.
- Шилжүүлэгт илгээгч данс `FOR UPDATE`-ээр түгжигдэж, үлдэгдэл/валют/төлөв шалгагдана.
- Зээлийн төлбөр: хүү = үлдэгдэл × хүү / 12, үлдсэн хэсэг нь үндсэн төлбөр.
- Хэрэглэгч зөвхөн өөрийн данс/гүйлгээ/зээлд хандах боломжтой (`customer_id` шалгалт бүх query-д).
- Үлдэгдэл хүрэлцэхгүй, валют зөрүүтэй, ижил данс руу шилжүүлэх зэрэг тохиолдолд 400 алдаа буцаана.

---

## 5. Web хуудсууд

| Зам | Агуулга |
| --- | --- |
| `/login`, `/register` | JWT нэвтрэлт, бүртгэл |
| `/dashboard` | Үлдэгдэл, сарын урсгал (bar chart), зарлагын ангилал, сүүлийн гүйлгээ, товлосон төлбөр |
| `/accounts` | Дансны карт, шинэ данс нээх, царцлах |
| `/transactions` | Шүүлт + хуудаслалт бүхий гүйлгээний дэвтэр |
| `/transfers` | Шилжүүлэг (хүлээн авагч эсвэл дансны дугаараар) + түүх |
| `/cards` | Картын визуал, захиалах/блоклох/устгах |
| `/loans` | Зээлийн явц, хүсэлт, төлбөр |
| `/savings` | Зорилгот хадгаламж, нэмэх/гаргах |
| `/beneficiaries` | CRUD |
| `/bills` | Төлбөр төлөх + түүх |
| `/income` | Орлого бүртгэх + түүх |
| `/scheduled` | Товлосон төлбөр, гараар гүйцэтгэх/цуцлах |
| `/notifications` | Мэдэгдэл унших/устгах |
| `/support` | Тусламжийн хүсэлт |

---

## 6. Бие даалтын шаардлагын биелэлт

MBCS201 — Database хичээлийн мини төслийн 7 бүрдлийн биелэлт:

| # | Шаардлага | Хаана байгаа |
| --- | --- | --- |
| 1 | ERD ба харилцааны кардиналит | `docs/ERD.md` §1–2 (Mermaid ER диаграм + кардиналитын хүснэгт) |
| 2 | Реляцийн схем ба түлхүүрүүд | `docs/ERD.md` §3 (PK / кандидат түлхүүр / FK, нормчлолын шалгалт) |
| 3 | CREATE TABLE файл ба хязгаарлалтууд | `db/schema.sql` (16 хүснэгт), `db/indexes.sql`, `db/views.sql` |
| 4 | Жишиг өгөгдөл | `db/seed.sql` — 4 харилцагч, 7 данс, 6 карт, 4 зээл, 4 хадгаламж, 33 гүйлгээ, 10 ангилал |
| 5 | Дор хаяж 15 SQL асуулга | `db/queries.sql` — **20 асуулга**, 3 шатлалд (6 + 6 + 8) |
| 6 | Товч тайлан | `docs/PROJECT-REPORT.md` (5 хэсэг) + `docs/QUERY-RESULTS.md` |
| 7 | Хамгаалалт | `docs/SLIDES.md` (10 мин төлөвлөгөө) + `docs/DEFENSE-QA.md` (гишүүн тус бүрийн асуулт-хариулт) + `docs/PROJECT-REPORT.md` §5 |

### Асуулгын 3 шатлал

| Шатлал | Асуулга | Агуулга |
| --- | --- | --- |
| 1 | 1–6 | `SELECT`, `WHERE`, `IN`, `BETWEEN`, `IS NULL`, `ORDER BY` — нэг хүснэгт |
| 2 | 7–12 | `JOIN`, `LEFT JOIN`, `GROUP BY`, `HAVING`, `COUNT/SUM/AVG`, `FILTER` |
| 3 | 13–20 | `NOT EXISTS`, `NOT IN`, скаляр ба корреляцтай дэд асуулга, `VIEW`, `RANK()` |

### Асуулгыг ажиллуулах

```powershell
# 1) Схем + өгөгдөл + индекс + харагдац
node scripts\setup-db.mjs

# 2) 20 асуулгыг ажиллуулж, үр дүнг тайланд буулгах
node scripts\run-queries.mjs
```

`run-queries.mjs` нь `db/queries.sql`-ээс асуулга бүрийг уншиж, `psql`-ээр
ажиллуулаад үр дүнг Markdown хүснэгт болгон `docs/PROJECT-REPORT.md`-ийн
4-р хэсэг болон `docs/QUERY-RESULTS.md`-д бичнэ. Тиймээс тайланд орсон
асуулга бүр бодитоор ажилласан үр дүнтэй байна.

---

## 7. GitHub-д нийтлэх

```powershell
git init
git add .
git commit -m "Bank Bus — fullstack дижитал банк, SQL асуулгын багц"
git branch -M main
git remote add origin https://github.com/<username>/bank-bus.git
git push -u origin main
```

`.gitignore` нь `node_modules/`, `.next/`, `.env`, `.pgdata/`, `*.log` зэргийг
хасдаг тул нууц мэдээлэл, том файл repository-д орохгүй.
| `/profile` | Профайл, нууц үг |
| `/security` | Нэвтрэлтийн түүх |

---

## 6. Орчны хувьсагчид

`server/.env`:

```
PORT=4000
DATABASE_URL=postgres://bankbus:bankbus_dev_pw@127.0.0.1:5433/bank_bus
JWT_SECRET=<үйлдвэрлэлд заавал солино>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
```

`web/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

---

## 7. Тэмдэглэл

- **Тусдаа Postgres instance:** 5432 порт дээрх серверийн нууц үг мэдэгдэхгүй байсан тул
  төслийн `.pgdata/` фолдерт шинэ cluster (`bankbus` хэрэглэгч, порт **5433**) үүсгэсэн.
  `scripts/start-db.ps1` / `stop-db.ps1`-ээр удирдана. `.pgdata/` нь git-д орохгүй.
- **AutoRun онцлог:** энэ машины `HKCU\Software\Microsoft\Command Processor\AutoRun`
  (`RuntimeHost.exe`) нь `cmd.exe`-ээр эхэлсэн процессын stdout-д мөр нэмдэг. postgres
  эхлэхдээ `cmd /c postgres -V`-ээр хувилбар шалгадаг тул `start-db.ps1` нь AutoRun-ийг
  түр унтраагаад, эхэлсний дараа буцааж тавина.
- Датабаазыг цэвэр seed төлөвт буцаах: `node scripts/setup-db.mjs`.
- API-г build хийх: `npm --prefix server run build` → `npm --prefix server start`.
- Web-ийг build хийх: `npm --prefix web run build`.
#   b a n k b u s 
 
 