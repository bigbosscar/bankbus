-- Bank_bus — schema (generated from Bank_bus.pgerd / pgModeler)
-- 16 tables with the exact column types, defaults and PK / UNIQUE / FK constraints.

BEGIN;

DROP TABLE IF EXISTS bill_payments CASCADE;
DROP TABLE IF EXISTS "transaction" CASCADE;
DROP TABLE IF EXISTS transfers CASCADE;
DROP TABLE IF EXISTS loan_payments CASCADE;
DROP TABLE IF EXISTS savings CASCADE;
DROP TABLE IF EXISTS loans CASCADE;
DROP TABLE IF EXISTS cards CASCADE;
DROP TABLE IF EXISTS scheduled_payments CASCADE;
DROP TABLE IF EXISTS beneficiaries CASCADE;
DROP TABLE IF EXISTS income CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS support_tickets CASCADE;
DROP TABLE IF EXISTS login_history CASCADE;
DROP TABLE IF EXISTS transaction_categories CASCADE;
DROP TABLE IF EXISTS account CASCADE;
DROP TABLE IF EXISTS customer CASCADE;

-- ---------------------------------------------------------------- customer
CREATE TABLE customer (
    customer_id         serial       NOT NULL,
    name                varchar(100) NOT NULL,
    phone               varchar(20),
    email               varchar(120),
    address             varchar(255),
    date_of_birth       date,
    created_date        timestamp    DEFAULT CURRENT_TIMESTAMP,
    password_hash       varchar(255) NOT NULL,
    verification_status varchar(20)  DEFAULT 'Pending',
    CONSTRAINT customer_pkey PRIMARY KEY (customer_id)
);

-- ----------------------------------------------------------------- account
CREATE TABLE account (
    account_id     serial        NOT NULL,
    customer_id    integer       NOT NULL,
    account_number varchar(30)   NOT NULL,
    account_type   varchar(20)   NOT NULL,
    balance        numeric(14,2) NOT NULL DEFAULT 0.00,
    currency       varchar(3)    NOT NULL DEFAULT 'MNT',
    open_date      date          DEFAULT CURRENT_DATE,
    status         varchar(20)   DEFAULT 'Active',
    updated_date   timestamp     DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT account_pkey PRIMARY KEY (account_id),
    CONSTRAINT account_account_number_key UNIQUE (account_number),
    CONSTRAINT fk_account_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE RESTRICT
);

-- ------------------------------------------------------------------- cards
CREATE TABLE cards (
    card_id      serial      NOT NULL,
    account_id   integer     NOT NULL,
    card_number  varchar(19) NOT NULL,
    card_type    varchar(20) NOT NULL,
    expiry_date  date        NOT NULL,
    status       varchar(20) DEFAULT 'Active',
    created_date date        DEFAULT CURRENT_DATE,
    CONSTRAINT cards_pkey PRIMARY KEY (card_id),
    CONSTRAINT fk_card_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE CASCADE
);

-- ------------------------------------------------------------------- loans
CREATE TABLE loans (
    loan_id           serial        NOT NULL,
    customer_id       integer       NOT NULL,
    principal         numeric(14,2) NOT NULL,
    interest_rate     numeric(5,2)  NOT NULL,
    term_months       integer       NOT NULL,
    remaining_balance numeric(14,2) NOT NULL,
    start_date        date          DEFAULT CURRENT_DATE,
    status            varchar(20)   DEFAULT 'Active',
    CONSTRAINT loans_pkey PRIMARY KEY (loan_id),
    CONSTRAINT fk_loan_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE RESTRICT
);

-- ---------------------------------------------------------- loan_payments
CREATE TABLE loan_payments (
    loan_payment_id serial        NOT NULL,
    loan_id         integer       NOT NULL,
    payment_amount  numeric(14,2) NOT NULL,
    principal_paid  numeric(14,2) NOT NULL,
    interest_paid   numeric(14,2) NOT NULL,
    payment_date    timestamp     DEFAULT CURRENT_TIMESTAMP,
    status          varchar(20)   DEFAULT 'Completed',
    CONSTRAINT loan_payments_pkey PRIMARY KEY (loan_payment_id),
    CONSTRAINT fk_loan_payment_loan FOREIGN KEY (loan_id)
        REFERENCES loans (loan_id) ON UPDATE NO ACTION ON DELETE RESTRICT
);

-- ----------------------------------------------------------------- savings
CREATE TABLE savings (
    savings_id         serial        NOT NULL,
    account_id         integer,
    saved_amount       numeric(14,2) DEFAULT 0.00,
    goal_amount        numeric(14,2),
    interest_rate      numeric(5,2),
    start_date         date          DEFAULT CURRENT_DATE,
    maturity_date      date,
    last_interest_date date,
    status             varchar(20)   DEFAULT 'Active',
    CONSTRAINT savings_pkey PRIMARY KEY (savings_id),
    CONSTRAINT fk_savings_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE SET NULL
);

-- ------------------------------------------------------------- "transaction"
CREATE TABLE "transaction" (
    transaction_id   serial        NOT NULL,
    account_id       integer       NOT NULL,
    trans_type       varchar(30)   NOT NULL,
    amount           numeric(14,2) NOT NULL,
    trans_date       timestamp     DEFAULT CURRENT_TIMESTAMP,
    description      varchar(255),
    balance_after    numeric(14,2) NOT NULL,
    loan_id          integer,
    status           varchar(20)   DEFAULT 'Completed',
    reference_number varchar(50),
    CONSTRAINT transaction_pkey PRIMARY KEY (transaction_id),
    CONSTRAINT transaction_reference_number_key UNIQUE (reference_number),
    CONSTRAINT fk_transaction_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_loan FOREIGN KEY (loan_id)
        REFERENCES loans (loan_id) ON UPDATE NO ACTION ON DELETE SET NULL
);

-- ---------------------------------------------------------------- transfers
CREATE TABLE transfers (
    transfer_id      serial        NOT NULL,
    from_account_id  integer       NOT NULL,
    to_account_id    integer       NOT NULL,
    amount           numeric(14,2) NOT NULL,
    transfer_date    timestamp     DEFAULT CURRENT_TIMESTAMP,
    description      varchar(255),
    status           varchar(20)   DEFAULT 'Completed',
    reference_number varchar(50),
    CONSTRAINT transfers_pkey PRIMARY KEY (transfer_id),
    CONSTRAINT transfers_reference_number_key UNIQUE (reference_number),
    CONSTRAINT fk_transfer_sender FOREIGN KEY (from_account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE RESTRICT,
    CONSTRAINT fk_transfer_receiver FOREIGN KEY (to_account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE RESTRICT
);

-- ------------------------------------------------------------ beneficiaries
CREATE TABLE beneficiaries (
    beneficiary_id   serial       NOT NULL,
    customer_id      integer      NOT NULL,
    beneficiary_name varchar(100) NOT NULL,
    account_number   varchar(30)  NOT NULL,
    bank_name        varchar(100) NOT NULL,
    created_date     timestamp    DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT beneficiaries_pkey PRIMARY KEY (beneficiary_id),
    CONSTRAINT fk_beneficiary_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE CASCADE
);

-- ------------------------------------------------------------ bill_payments
CREATE TABLE bill_payments (
    payment_id     serial        NOT NULL,
    account_id     integer       NOT NULL,
    bill_type      varchar(30)   NOT NULL,
    provider_name  varchar(100),
    amount         numeric(14,2) NOT NULL,
    payment_date   timestamp     DEFAULT CURRENT_TIMESTAMP,
    status         varchar(20)   DEFAULT 'Completed',
    transaction_id integer,
    CONSTRAINT bill_payments_pkey PRIMARY KEY (payment_id),
    CONSTRAINT fk_bill_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE RESTRICT,
    CONSTRAINT fk_bill_transaction FOREIGN KEY (transaction_id)
        REFERENCES "transaction" (transaction_id) ON UPDATE NO ACTION ON DELETE SET NULL
);

-- ------------------------------------------------------------------ income
CREATE TABLE income (
    income_id    serial        NOT NULL,
    account_id   integer       NOT NULL,
    income_type  varchar(30)   NOT NULL,
    source_name  varchar(100),
    amount       numeric(14,2) NOT NULL,
    income_date  timestamp     DEFAULT CURRENT_TIMESTAMP,
    description  varchar(255),
    status       varchar(20)   DEFAULT 'Completed',
    CONSTRAINT income_pkey PRIMARY KEY (income_id),
    CONSTRAINT fk_income_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE RESTRICT
);

-- -------------------------------------------------------- scheduled_payments
CREATE TABLE scheduled_payments (
    scheduled_payment_id serial        NOT NULL,
    account_id           integer       NOT NULL,
    recipient_name       varchar(100)  NOT NULL,
    amount               numeric(14,2) NOT NULL,
    scheduled_date       timestamp     NOT NULL,
    frequency            varchar(20)   NOT NULL,
    status               varchar(20)   DEFAULT 'Scheduled',
    CONSTRAINT scheduled_payments_pkey PRIMARY KEY (scheduled_payment_id),
    CONSTRAINT fk_sched_payment_account FOREIGN KEY (account_id)
        REFERENCES account (account_id) ON UPDATE NO ACTION ON DELETE CASCADE
);

-- ----------------------------------------------------------- notifications
CREATE TABLE notifications (
    notification_id   serial       NOT NULL,
    customer_id       integer      NOT NULL,
    notification_type varchar(30)  NOT NULL,
    message           varchar(255) NOT NULL,
    created_date      timestamp    DEFAULT CURRENT_TIMESTAMP,
    is_read           boolean      DEFAULT false,
    CONSTRAINT notifications_pkey PRIMARY KEY (notification_id),
    CONSTRAINT fk_notification_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE CASCADE
);

-- --------------------------------------------------------- support_tickets
CREATE TABLE support_tickets (
    ticket_id    serial        NOT NULL,
    customer_id  integer       NOT NULL,
    subject      varchar(120)  NOT NULL,
    message      varchar(1000) NOT NULL,
    created_date timestamp     DEFAULT CURRENT_TIMESTAMP,
    status       varchar(20)   DEFAULT 'Open',
    CONSTRAINT support_tickets_pkey PRIMARY KEY (ticket_id),
    CONSTRAINT fk_ticket_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE CASCADE
);

-- ---------------------------------------------------------- login_history
CREATE TABLE login_history (
    login_history_id serial      NOT NULL,
    customer_id      integer     NOT NULL,
    login_time       timestamp   DEFAULT CURRENT_TIMESTAMP,
    result           varchar(20) NOT NULL,
    device_info      varchar(255),
    CONSTRAINT login_history_pkey PRIMARY KEY (login_history_id),
    CONSTRAINT fk_login_customer FOREIGN KEY (customer_id)
        REFERENCES customer (customer_id) ON UPDATE NO ACTION ON DELETE CASCADE
);

-- ------------------------------------------------------ transaction_categories
CREATE TABLE transaction_categories (
    category_id   serial      NOT NULL,
    category_name varchar(50) NOT NULL,
    description   varchar(255),
    CONSTRAINT transaction_categories_pkey PRIMARY KEY (category_id),
    CONSTRAINT transaction_categories_category_name_key UNIQUE (category_name)
);

CREATE INDEX idx_account_customer ON account (customer_id);
CREATE INDEX idx_transaction_account_date ON "transaction" (account_id, trans_date DESC);
CREATE INDEX idx_transfer_from ON transfers (from_account_id);
CREATE INDEX idx_transfer_to ON transfers (to_account_id);
CREATE INDEX idx_loan_customer ON loans (customer_id);
CREATE INDEX idx_loan_payment_loan ON loan_payments (loan_id);
CREATE INDEX idx_beneficiary_customer ON beneficiaries (customer_id);
CREATE INDEX idx_bill_account ON bill_payments (account_id);
CREATE INDEX idx_income_account ON income (account_id);
CREATE INDEX idx_sched_account ON scheduled_payments (account_id);
CREATE INDEX idx_notification_customer ON notifications (customer_id, created_date DESC);
CREATE INDEX idx_ticket_customer ON support_tickets (customer_id);
CREATE INDEX idx_login_customer ON login_history (customer_id, login_time DESC);
CREATE INDEX idx_cards_account ON cards (account_id);

COMMIT;
