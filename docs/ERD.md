# Bank_bus — ERD ба реляцийн схем

Энэ баримт нь `Bank_bus.pgerd` (pgModeler) эх диаграмаас үүссэн 16 хүснэгтийн
биет, харилцаа, кардиналитыг тайлбарлана. Ажиллах DDL файл нь `db/schema.sql`.

---

## 1. ERD (биет ба харилцаа)

```mermaid
erDiagram
    customer ||--o{ account : "эзэмшинэ"
    customer ||--o{ loans : "авна"
    customer ||--o{ beneficiaries : "бүртгэнэ"
    customer ||--o{ notifications : "хүлээн авна"
    customer ||--o{ support_tickets : "илгээнэ"
    customer ||--o{ login_history : "үүсгэнэ"

    account ||--o{ cards : "холбогдоно"
    account ||--o{ savings : "хуримтлуулна"
    account ||--o{ "transaction" : "хөтөлнө"
    account ||--o{ transfers : "илгээгч данс"
    account ||--o{ transfers : "хүлээн авагч данс"
    account ||--o{ bill_payments : "төлнө"
    account ||--o{ income : "бүртгэнэ"
    account ||--o{ scheduled_payments : "товлоно"

    loans ||--o{ loan_payments : "төлөгдөнө"
    loans |o--o{ "transaction" : "зээлийн төлбөр"
    "transaction" |o--o| bill_payments : "гүйлгээний холбоос"

    customer {
        serial customer_id PK
        varchar name
        varchar email UK
        varchar phone
        varchar address
        date date_of_birth
        varchar password_hash
        varchar verification_status
    }
    account {
        serial account_id PK
        int customer_id FK
        varchar account_number UK
        varchar account_type
        numeric balance
        varchar currency
        varchar status
    }
    cards {
        serial card_id PK
        int account_id FK
        varchar card_number
        varchar card_type
        date expiry_date
        varchar status
    }
    loans {
        serial loan_id PK
        int customer_id FK
        numeric principal
        numeric interest_rate
        int term_months
        numeric remaining_balance
        varchar status
    }
    loan_payments {
        serial loan_payment_id PK
        int loan_id FK
        numeric payment_amount
        numeric principal_paid
        numeric interest_paid
        varchar status
    }
    savings {
        serial savings_id PK
        int account_id FK
        numeric saved_amount
        numeric goal_amount
        numeric interest_rate
        date maturity_date
        varchar status
    }
    "transaction" {
        serial transaction_id PK
        int account_id FK
        varchar trans_type
        numeric amount
        numeric balance_after
        int loan_id FK
        varchar reference_number UK
    }
    transfers {
        serial transfer_id PK
        int from_account_id FK
        int to_account_id FK
        numeric amount
        varchar reference_number UK
    }
    beneficiaries {
        serial beneficiary_id PK
        int customer_id FK
        varchar beneficiary_name
        varchar account_number
        varchar bank_name
    }
    bill_payments {
        serial payment_id PK
        int account_id FK
        varchar bill_type
        numeric amount
        int transaction_id FK
    }
    income {
        serial income_id PK
        int account_id FK
        varchar income_type
        numeric amount
    }
    scheduled_payments {
        serial scheduled_payment_id PK
        int account_id FK
        varchar recipient_name
        numeric amount
        timestamp scheduled_date
        varchar frequency
        varchar status
    }
    notifications {
        serial notification_id PK
        int customer_id FK
        varchar notification_type
        varchar message
        boolean is_read
    }
    support_tickets {
        serial ticket_id PK
        int customer_id FK
        varchar subject
        varchar message
        varchar status
    }
    login_history {
        serial login_history_id PK
        int customer_id FK
        timestamp login_time
        varchar result
        varchar device_info
    }
    transaction_categories {
        serial category_id PK
        varchar category_name UK
        varchar description
    }
```

> Тайлбар: `transaction_categories` нь бие даасан лавлах хүснэгт тул ERD дээр
> бусад биеттэй холбогдоогүй. `savings.account_id` нь `NULL` байж болох тул
> `account ||--o{ savings` харилцаа 0..N талтай.

## 2. Харилцаа ба кардиналит

| # | Харилцаа | Кардиналит | Гадаад түлхүүр (олон тал) | Тайлбар |
| --- | --- | --- | --- | --- |
| 1 | customer – account | 1 : N | `account.customer_id` | Нэг хэрэглэгч олон данс эзэмшинэ |
| 2 | account – cards | 1 : N | `cards.account_id` | Данс хаагдвал карт CASCADE устна |
| 3 | customer – loans | 1 : N | `loans.customer_id` | Зээлийг зөвхөн эзэмшигч харна |
| 4 | loans – loan_payments | 1 : N | `loan_payments.loan_id` | Зээлийн төлбөрийн түүх |
| 5 | account – savings | 1 : N (0..N) | `savings.account_id` | ON DELETE SET NULL |
| 6 | account – transaction | 1 : N | `"transaction".account_id` | Гүйлгээний дэвтэр |
| 7 | account – transfers | 1 : N × 2 | `from_account_id`, `to_account_id` | Нэг шилжүүлэг хоёр дансыг холбоно |
| 8 | loans – transaction | 1 : N (0..N) | `"transaction".loan_id` | Зээлийн төлбөрийн гүйлгээ |
| 9 | account – bill_payments | 1 : N | `bill_payments.account_id` | Төлбөр |
| 10 | transaction – bill_payments | 1 : 0..1 | `bill_payments.transaction_id` | Төлбөрийг гүйлгээтэй холбоно |
| 11 | account – income | 1 : N | `income.account_id` | Орлогын бүртгэл |
| 12 | account – scheduled_payments | 1 : N | `scheduled_payments.account_id` | Давтамжтай төлбөр |
| 13 | customer – beneficiaries | 1 : N | `beneficiaries.customer_id` | Байнгын хүлээн авагч |
| 14 | customer – notifications | 1 : N | `notifications.customer_id` | Мэдэгдэл |
| 15 | customer – support_tickets | 1 : N | `support_tickets.customer_id` | Тусламжийн хүсэлт |
| 16 | customer – login_history | 1 : N | `login_history.customer_id` | Нэвтрэлтийн аудит |

Олон-олон харилцаа шууд байхгүй: `transfers`, `bill_payments`, `loan_payments`
зэрэг холбох хүснэгтүүд нь хоёр биетийг холбож, харилцааны шинж чанарыг
(`amount`, `payment_date`, `status`) өөртөө хадгална.

## 3. Реляцийн схем ба түлхүүрүүд

| Хүснэгт | Анхдагч түлхүүр | Кандидат / давтагдашгүй түлхүүр | Гадаад түлхүүр |
| --- | --- | --- | --- |
| `customer` | `customer_id` | `email` (uq_customer_email) | — |
| `account` | `account_id` | `account_number` | `customer_id → customer` |
| `cards` | `card_id` | — | `account_id → account` |
| `loans` | `loan_id` | — | `customer_id → customer` |
| `loan_payments` | `loan_payment_id` | — | `loan_id → loans` |
| `savings` | `savings_id` | — | `account_id → account` |
| `"transaction"` | `transaction_id` | `reference_number` | `account_id → account`, `loan_id → loans` |
| `transfers` | `transfer_id` | `reference_number` | `from_account_id`, `to_account_id → account` |
| `beneficiaries` | `beneficiary_id` | — | `customer_id → customer` |
| `bill_payments` | `payment_id` | — | `account_id → account`, `transaction_id → "transaction"` |
| `income` | `income_id` | — | `account_id → account` |
| `scheduled_payments` | `scheduled_payment_id` | — | `account_id → account` |
| `notifications` | `notification_id` | — | `customer_id → customer` |
| `support_tickets` | `ticket_id` | — | `customer_id → customer` |
| `login_history` | `login_history_id` | — | `customer_id → customer` |
| `transaction_categories` | `category_id` | `category_name` | — |

### Түлхүүр сонголтын үндэслэл

- **`customer_id` (суррогат түлхүүр):** имэйл, утас өөрчлөгдөж болох тул
  тэдгээрийг анхдагч түлхүүр болгохгүй. Имэйл нь `UNIQUE` индексээр
  кандидат түлхүүр хэвээр үлдэнэ.
- **`account_number` (бизнес түлхүүр):** банкны практикт дансны дугаар
  давтагдашгүй бөгөөд харилцагчид танигддаг тул `UNIQUE` хязгаарлалттай.
- **`reference_number`:** гүйлгээ, шилжүүлэг бүрт `TX-…`, `TR-…` хэлбэрийн
  давтагдашгүй дугаар үүсгэж, давхар гүйлгээнээс сэргийлнэ.

### Нормчлолын шалгалт

- **1NF:** Бүх багана хуваагдашгүй (атом) утга хадгална. Хаяг нь нэг
  `varchar` талбар боловч тайланд задлан ашигладаггүй тул зөрчил үүсэхгүй.
- **2NF:** Бүх хүснэгтийн анхдагч түлхүүр нэг баганатай (суррогат), тиймээс
  хос түлхүүрийн хэсгээс хамаарах багана байх боломжгүй.
- **3NF:** Дамжин хамаарах багана байхгүй. Жишээ нь `account` дотор
  `customer_name` хадгалаагүй — нэр өөрчлөгдөхөд олон мөр засах шаардлагагүй.
  `"transaction".balance_after` нь тухайн мөчийн түүхэн баримт (тооцоолж
  сэргээх боломжгүй) тул зориуд хадгалсан.

### Хязгаарлалтууд

| Төрөл | Жишээ |
| --- | --- |
| `PRIMARY KEY` | 16 хүснэгт бүрт |
| `UNIQUE` | `account.account_number`, `transfers.reference_number`, `"transaction".reference_number`, `transaction_categories.category_name` |
| `FOREIGN KEY` | 17 гадаад түлхүүр (16 харилцаа; `transfers` хоёр дансыг холбодог тул хоёр FK-тай); `ON DELETE CASCADE` (cards, beneficiaries, notifications, support_tickets, login_history, scheduled_payments), `ON DELETE SET NULL` (savings, `"transaction".loan_id`, bill_payments.transaction_id), бусад нь `RESTRICT` |
| `NOT NULL` | Бүх түлхүүр, `amount`, `balance`, `name` зэрэг заавал талбарууд |
| `DEFAULT` | `balance DEFAULT 0.00`, `status DEFAULT 'Active'`, `is_read DEFAULT false`, `created_date DEFAULT CURRENT_TIMESTAMP` |
| `CHECK` (сервер) | Аппликейшн түвшинд: дүн > 0, валют тохирох, үлдэгдэл хүрэлцэх — `server/src/lib/banking.ts` |

## 4. Индексүүд

`db/indexes.sql` нь гадаад түлхүүрийн багана болон давтагддаг шүүлтүүдэд
индекс нэмнэ. Гол нь:

- `idx_transaction_account_date (account_id, trans_date DESC)` — гүйлгээний
  дэвтэрийг хуудаслахад ашиглагдана.
- `idx_transfer_from`, `idx_transfer_to` — шилжүүлэгийг хоёр талаас хайна.
- `idx_notifications_customer_unread (customer_id, is_read)` — уншаагүй
  мэдэгдлийг `COUNT` хийхэд.
- `uq_customer_email` — давхар бүртгэлээс сэргийлэх кандидат түлхүүр.

## 5. Харагдацууд

`db/views.sql` дээр тодорхойлсон, асуулгын 15, 19-д ашиглагдах харагдацууд:

| View | Зорилго |
| --- | --- |
| `v_customer_overview` | Хэрэглэгч тус бүрийн данс, карт, зээл, хадгаламжийн тоо ба нийт үлдэгдэл |
| `v_account_turnover` | Дансны нийт орлого, зарлага, цэвэр урсгал, сүүлийн идэвх |
| `v_monthly_cashflow` | Сүүлийн 12 сарын орлого/зарлага (балансын өөрчлөлтөөр) |
| `v_savings_progress` | Хадгаламжийн зорилтын гүйцэтгэл (%) |
| `v_loan_summary` | Зээлийн төлсөн үндсэн/хүү, үлдэгдэл, төлбөрийн тоо |
