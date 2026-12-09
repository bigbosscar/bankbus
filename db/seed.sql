-- Bank_bus — demo seed data (Mongolian bank demo)
-- Every demo account uses the password: Password123!

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------- customers
INSERT INTO customer (customer_id, name, phone, email, address, date_of_birth, created_date, password_hash, verification_status) VALUES
 (1, 'Батбаяр Дорж',   '+976 9911 2233', 'batbayar@bankbus.mn', 'УБ, Сүхбаатар дүүрэг, 1-р хороо, 12-р байр 45 тоот', '1990-04-12', NOW() - INTERVAL '3 years', crypt('Password123!', gen_salt('bf')), 'Verified'),
 (2, 'Сарнай Ганбат',  '+976 8807 4411', 'sarnai@bankbus.mn',  'УБ, Баянгол дүүрэг, 3-р хороо, 8-р байр 12 тоот',   '1995-09-28', NOW() - INTERVAL '2 years', crypt('Password123!', gen_salt('bf')), 'Verified'),
 (3, 'Тэмүүлэн Эрдэнэ','+976 9555 6677', 'temuulen@bankbus.mn','Дархан-Уул, 5-р баг, Нарны зам 7',                    '1988-01-19', NOW() - INTERVAL '4 years', crypt('Password123!', gen_salt('bf')), 'Verified'),
 (4, 'Оюунаа Баяр',    '+976 9977 8899', 'oyunaa@bankbus.mn',  'Эрдэнэт, 2-р хороо, 33-р байр 7 тоот',               '1997-06-03', NOW() - INTERVAL '1 year',  crypt('Password123!', gen_salt('bf')), 'Pending');

-- -------------------------------------------------------------- accounts
INSERT INTO account (account_id, customer_id, account_number, account_type, balance, currency, open_date, status, updated_date) VALUES
 (1, 1, '5010000001', 'Харилцах',     8460000.00, 'MNT', DATE '2023-02-01', 'Active', NOW()),
 (2, 1, '5010000002', 'Хадгаламж',  15150000.00, 'MNT', DATE '2023-02-01', 'Active', NOW()),
 (3, 1, '5010000003', 'Харилцах',       1200.50, 'USD', DATE '2024-04-10', 'Active', NOW()),
 (4, 2, '5020000001', 'Харилцах',     1975000.00, 'MNT', DATE '2024-05-01', 'Active', NOW()),
 (5, 3, '5030000001', 'Харилцах',      900000.00, 'MNT', DATE '2022-08-15', 'Active', NOW()),
 (6, 3, '5030000002', 'Хадгаламж',    5000000.00, 'MNT', DATE '2023-11-02', 'Active', NOW()),
 (7, 4, '5040000001', 'Харилцах',     9300000.00, 'MNT', DATE '2025-06-11', 'Active', NOW());

-- ----------------------------------------------------------------- cards
INSERT INTO cards (card_id, account_id, card_number, card_type, expiry_date, status, created_date) VALUES
 (1, 1, '4539 1488 0343 6467', 'Visa Debit',  DATE '2028-06-30', 'Active', DATE '2023-02-05'),
 (2, 1, '5413 3354 1122 9087', 'Mastercard',  DATE '2027-11-30', 'Active', DATE '2024-01-20'),
 (3, 3, '4539 1200 4455 3311', 'Visa Debit',  DATE '2027-04-30', 'Active', DATE '2024-04-10'),
 (4, 4, '5486 7712 3344 1122', 'Mastercard',  DATE '2029-02-28', 'Active', DATE '2024-05-02'),
 (5, 5, '4024 0071 8899 5544', 'Visa Credit', DATE '2026-12-31', 'Blocked', DATE '2022-08-20'),
 (6, 7, '4539 9900 1122 7788', 'Visa Debit',  DATE '2028-09-30', 'Active', DATE '2025-06-11');

-- ----------------------------------------------------------------- loans
INSERT INTO loans (loan_id, customer_id, principal, interest_rate, term_months, remaining_balance, start_date, status) VALUES
 (1, 1, 20000000.00, 16.50, 36, 12450000.00, DATE '2025-03-01', 'Active'),
 (2, 2,  8000000.00, 18.00, 24,  3200000.00, DATE '2025-10-15', 'Active'),
 (3, 3, 45000000.00, 14.20, 60, 31500000.00, DATE '2024-02-01', 'Active'),
 (4, 4, 15000000.00, 17.80, 36, 15000000.00, DATE '2026-09-01', 'Active');

-- --------------------------------------------------------- loan payments
INSERT INTO loan_payments (loan_payment_id, loan_id, payment_amount, principal_paid, interest_paid, payment_date, status) VALUES
 (1, 1, 712500.00, 437500.00, 275000.00, TIMESTAMP '2026-06-01 10:15:00', 'Completed'),
 (2, 1, 712500.00, 443500.00, 269000.00, TIMESTAMP '2026-07-01 10:02:00', 'Completed'),
 (3, 1, 712500.00, 449600.00, 262900.00, TIMESTAMP '2026-08-01 09:48:00', 'Completed'),
 (4, 1, 712500.00, 455800.00, 256700.00, TIMESTAMP '2026-09-01 11:20:00', 'Completed'),
 (5, 1, 712500.00, 462100.00, 250400.00, TIMESTAMP '2026-10-01 10:05:00', 'Completed'),
 (6, 1, 712500.00, 468400.00, 244100.00, TIMESTAMP '2026-11-01 10:11:00', 'Completed'),
 (7, 2, 400000.00, 280000.00, 120000.00, TIMESTAMP '2026-10-15 14:30:00', 'Completed'),
 (8, 3, 1050000.00, 517500.00, 532500.00, TIMESTAMP '2026-10-05 16:00:00', 'Completed');

-- --------------------------------------------------------------- savings
INSERT INTO savings (savings_id, account_id, saved_amount, goal_amount, interest_rate, start_date, maturity_date, last_interest_date, status) VALUES
 (1, 2, 15150000.00, 20000000.00, 11.50, DATE '2023-02-01', DATE '2028-02-01', DATE '2026-10-01', 'Active'),
 (2, 2,  2500000.00,  6000000.00,  9.80, DATE '2025-05-10', DATE '2027-05-10', DATE '2026-10-10', 'Active'),
 (3, 6,  5000000.00,  8000000.00, 10.20, DATE '2023-11-02', DATE '2026-11-02', DATE '2026-10-02', 'Active'),
 (4, 7,  1200000.00,  3000000.00,  8.50, DATE '2025-07-01', DATE '2027-07-01', DATE '2026-10-01', 'Active');

-- ---------------------------------------------------------- "transaction"
-- account 1 (MNT checking) ledger — chronologically consistent balance_after
INSERT INTO "transaction" (transaction_id, account_id, trans_type, amount, trans_date, description, balance_after, loan_id, status, reference_number) VALUES
 (1,  1, 'Deposit',  3000000.00, TIMESTAMP '2026-06-01 09:00:00', 'Данс нээлгэх',                       3000000.00, NULL, 'Completed', 'TX-20260601-0001'),
 (2,  1, 'Deposit',  2800000.00, TIMESTAMP '2026-06-05 18:12:00', 'Цалин — Монгол Банк',                5800000.00, NULL, 'Completed', 'TX-20260605-0002'),
 (3,  1, 'Payment',   900000.00, TIMESTAMP '2026-06-07 12:40:00', 'Орон сууцны түрээс',                 4900000.00, NULL, 'Completed', 'TX-20260607-0003'),
 (4,  1, 'Payment',   185000.00, TIMESTAMP '2026-06-10 20:05:00', 'Хүнсний дэлгүүр — Номин',            4715000.00, NULL, 'Completed', 'TX-20260610-0004'),
 (5,  1, 'Payment',    95000.00, TIMESTAMP '2026-06-15 08:30:00', 'Цахилгаан — ДЦС',                    4620000.00, NULL, 'Completed', 'TX-20260615-0005'),
 (6,  1, 'Deposit',  2800000.00, TIMESTAMP '2026-07-05 18:20:00', 'Цалин — Монгол Банк',                7420000.00, NULL, 'Completed', 'TX-20260705-0006'),
 (7,  1, 'Payment',   900000.00, TIMESTAMP '2026-07-07 13:00:00', 'Орон сууцны түрээс',                 6520000.00, NULL, 'Completed', 'TX-20260707-0007'),
 (8,  1, 'Payment',   210000.00, TIMESTAMP '2026-07-12 19:15:00', 'Хүнсний дэлгүүр — Номин',            6310000.00, NULL, 'Completed', 'TX-20260712-0008'),
 (9,  1, 'Deposit',  2900000.00, TIMESTAMP '2026-08-05 18:05:00', 'Цалин — Монгол Банк',                9210000.00, NULL, 'Completed', 'TX-20260805-0009'),
 (10, 1, 'Payment',   900000.00, TIMESTAMP '2026-08-07 12:10:00', 'Орон сууцны түрээс',                 8310000.00, NULL, 'Completed', 'TX-20260807-0010'),
 (11, 1, 'Deposit',  2900000.00, TIMESTAMP '2026-09-05 18:02:00', 'Цалин — Монгол Банк',               11210000.00, NULL, 'Completed', 'TX-20260905-0011'),
 (12, 1, 'Payment',   900000.00, TIMESTAMP '2026-09-07 12:25:00', 'Орон сууцны түрээс',                10310000.00, NULL, 'Completed', 'TX-20260907-0012'),
 (13, 1, 'Deposit',  3000000.00, TIMESTAMP '2026-10-05 18:00:00', 'Цалин — Монгол Банк',               13310000.00, NULL, 'Completed', 'TX-20261005-0013'),
 (14, 1, 'Payment',   900000.00, TIMESTAMP '2026-10-07 12:35:00', 'Орон сууцны түрээс',                12410000.00, NULL, 'Completed', 'TX-20261007-0014'),
 (15, 1, 'Transfer', 5000000.00, TIMESTAMP '2026-10-20 09:30:00', 'Хадгаламж руу шилжүүлэг',            7410000.00, NULL, 'Completed', 'TX-20261020-0015'),
 (16, 1, 'Deposit',  3100000.00, TIMESTAMP '2026-11-05 18:08:00', 'Цалин — Монгол Банк',               10510000.00, NULL, 'Completed', 'TX-20261105-0016'),
 (17, 1, 'Payment',   900000.00, TIMESTAMP '2026-11-07 12:00:00', 'Орон сууцны түрээс',                 9610000.00, NULL, 'Completed', 'TX-20261107-0017'),
 (18, 1, 'Payment',   220000.00, TIMESTAMP '2026-11-12 19:40:00', 'Хүнсний дэлгүүр — Номин',            9390000.00, NULL, 'Completed', 'TX-20261112-0018'),
 (19, 1, 'Payment',   450000.00, TIMESTAMP '2026-11-14 21:10:00', 'Онлайн худалдан авалт — Шоппи',      8940000.00, NULL, 'Completed', 'TX-20261114-0019'),
 (20, 1, 'Payment',   130000.00, TIMESTAMP '2026-11-16 08:45:00', 'Ус, дулаан — Орон сууцны засаг',     8810000.00, NULL, 'Completed', 'TX-20261116-0020'),
 (21, 1, 'Transfer',  350000.00, TIMESTAMP '2026-11-18 15:22:00', 'Шилжүүлэг — Сарнай Ганбат',          8460000.00, NULL, 'Completed', 'TX-20261118-0021'),
 (22, 2, 'Deposit', 10000000.00, TIMESTAMP '2026-03-01 10:00:00', 'Хадгаламжийн данс нээлгэх',         10000000.00, NULL, 'Completed', 'TX-20260301-0022'),
 (23, 2, 'Interest',  150000.00, TIMESTAMP '2026-07-01 00:05:00', 'Хүүгийн орлого',                    10150000.00, NULL, 'Completed', 'TX-20260701-0023'),
 (24, 2, 'Transfer', 5000000.00, TIMESTAMP '2026-10-20 09:30:00', 'Харилцах данснаас шилжүүлэг',       15150000.00, NULL, 'Completed', 'TX-20261020-0024'),
 (25, 3, 'Deposit',     1000.00, TIMESTAMP '2026-04-10 11:00:00', 'Данс нээлгэх (USD)',                  1000.00, NULL, 'Completed', 'TX-20260410-0025'),
 (26, 3, 'Deposit',      200.50, TIMESTAMP '2026-09-01 14:20:00', 'Гадаад орлого',                       1200.50, NULL, 'Completed', 'TX-20260901-0026'),
 (27, 4, 'Deposit',  1800000.00, TIMESTAMP '2026-05-01 09:10:00', 'Данс нээлгэх',                       1800000.00, NULL, 'Completed', 'TX-20260501-0027'),
 (28, 4, 'Transfer',  350000.00, TIMESTAMP '2026-11-18 15:22:00', 'Батбаяр Доржоос хүлээн авсан',       2150000.00, NULL, 'Completed', 'TX-20261118-0028'),
 (29, 5, 'Deposit',   780000.00, TIMESTAMP '2026-10-01 09:00:00', 'Цалин',                                780000.00, NULL, 'Completed', 'TX-20261001-0029'),
 (30, 7, 'Deposit',  9300000.00, TIMESTAMP '2026-09-15 10:00:00', 'Цалин — Эрдэнэт ҮЙЛ',                9300000.00, NULL, 'Completed', 'TX-20260915-0030'),
 (31, 4, 'Payment',    55000.00, TIMESTAMP '2026-11-03 19:30:00', 'Телевиз — Скаймедиа',                1745000.00, NULL, 'Completed', 'TX-20261103-0031'),
 (32, 4, 'Transfer',  120000.00, TIMESTAMP '2026-11-10 11:05:00', 'Бэлэн мөнгөний шилжүүлэг',           1625000.00, NULL, 'Completed', 'TX-20261110-0032'),
 (33, 5, 'Transfer',  120000.00, TIMESTAMP '2026-11-10 11:05:00', 'Сарнай Ганбатаас хүлээн авсан',       900000.00, NULL, 'Completed', 'TX-20261110-0033');

-- -------------------------------------------------------------- transfers
INSERT INTO transfers (transfer_id, from_account_id, to_account_id, amount, transfer_date, description, status, reference_number) VALUES
 (1, 1, 2, 5000000.00, TIMESTAMP '2026-10-20 09:30:00', 'Хадгаламж руу шилжүүлэг',     'Completed', 'TR-20261020-0001'),
 (2, 1, 4,  350000.00, TIMESTAMP '2026-11-18 15:22:00', 'Шилжүүлэг — Сарнай Ганбат',  'Completed', 'TR-20261118-0002'),
 (3, 4, 5,  120000.00, TIMESTAMP '2026-11-10 11:05:00', 'Бэлэн мөнгөний шилжүүлэг',    'Completed', 'TR-20261110-0003');

-- ---------------------------------------------------------- beneficiaries
INSERT INTO beneficiaries (beneficiary_id, customer_id, beneficiary_name, account_number, bank_name, created_date) VALUES
 (1, 1, 'Сарнай Ганбат',   '5020000001', 'Банк Бус',   NOW() - INTERVAL '18 months'),
 (2, 1, 'Тэмүүлэн Эрдэнэ','5030000001', 'Банк Бус',   NOW() - INTERVAL '11 months'),
 (3, 1, 'Ганзориг Бат',    '5100112233', 'Хаан Банк',  NOW() - INTERVAL '4 months'),
 (4, 1, 'Доржпалам Сүх',   '5900445566', 'Голомт Банк',NOW() - INTERVAL '2 months'),
 (5, 2, 'Батбаяр Дорж',    '5010000001', 'Банк Бус',   NOW() - INTERVAL '9 months');

-- ---------------------------------------------------------- bill_payments
INSERT INTO bill_payments (payment_id, account_id, bill_type, provider_name, amount, payment_date, status, transaction_id) VALUES
 (1, 1, 'Цахилгаан', 'ДЦС-4',        95000.00, TIMESTAMP '2026-06-15 08:30:00', 'Completed', 5),
 (2, 1, 'Ус',        'УБ Ус',       130000.00, TIMESTAMP '2026-11-16 08:45:00', 'Completed', 20),
 (3, 1, 'Интернет',  'Юнител',       89000.00, TIMESTAMP '2026-11-10 10:00:00', 'Completed', NULL),
 (4, 1, 'Гар утас',  'Мобиком',      45000.00, TIMESTAMP '2026-11-11 10:12:00', 'Completed', NULL),
 (5, 1, 'Даатгал',   'Монгол Даатгал', 320000.00, TIMESTAMP '2026-10-25 09:00:00', 'Completed', NULL),
 (6, 4, 'Телевиз',   'Скаймедиа',     55000.00, TIMESTAMP '2026-11-03 19:30:00', 'Completed', 31);

-- ------------------------------------------------------------------ income
INSERT INTO income (income_id, account_id, income_type, source_name, amount, income_date, description, status) VALUES
 (1, 1, 'Цалин',   'Монгол Банк ХХК',   2800000.00, TIMESTAMP '2026-06-05 18:12:00', '6-р сарын цалин',   'Completed'),
 (2, 1, 'Цалин',   'Монгол Банк ХХК',   2800000.00, TIMESTAMP '2026-07-05 18:20:00', '7-р сарын цалин',   'Completed'),
 (3, 1, 'Цалин',   'Монгол Банк ХХК',   2900000.00, TIMESTAMP '2026-08-05 18:05:00', '8-р сарын цалин',   'Completed'),
 (4, 1, 'Цалин',   'Монгол Банк ХХК',   2900000.00, TIMESTAMP '2026-09-05 18:02:00', '9-р сарын цалин',   'Completed'),
 (5, 1, 'Цалин',   'Монгол Банк ХХК',   3000000.00, TIMESTAMP '2026-10-05 18:00:00', '10-р сарын цалин',  'Completed'),
 (6, 1, 'Цалин',   'Монгол Банк ХХК',   3100000.00, TIMESTAMP '2026-11-05 18:08:00', '11-р сарын цалин',  'Completed'),
 (7, 2, 'Хүү',     'Банк Бус',           150000.00, TIMESTAMP '2026-07-01 00:05:00', 'Хадгаламжийн хүү',  'Completed'),
 (8, 1, 'Нэмэлт',  'Фриланс ажил',       450000.00, TIMESTAMP '2026-11-08 15:00:00', 'Дизайн төсөл',      'Completed'),
 (9, 5, 'Цалин',   'Эрдэнэт ҮЙЛ',        780000.00, TIMESTAMP '2026-10-01 09:00:00', '10-р сарын цалин',  'Completed');

-- ------------------------------------------------------ scheduled_payments
INSERT INTO scheduled_payments (scheduled_payment_id, account_id, recipient_name, amount, scheduled_date, frequency, status) VALUES
 (1, 1, 'Орон сууцны түрээс', 900000.00, TIMESTAMP '2026-12-07 12:00:00', 'Сар бүр',   'Scheduled'),
 (2, 1, 'Юнител интернет',    89000.00, TIMESTAMP '2026-12-10 10:00:00', 'Сар бүр',   'Scheduled'),
 (3, 1, 'Монгол Даатгал',    320000.00, TIMESTAMP '2026-12-25 09:00:00', 'Сар бүр',   'Scheduled'),
 (4, 1, 'Хүүхдийн сургалт',  450000.00, TIMESTAMP '2026-12-01 08:00:00', 'Сар бүр',   'Completed'),
 (5, 4, 'Скаймедиа',          55000.00, TIMESTAMP '2026-12-03 19:00:00', 'Сар бүр',   'Scheduled');

-- ----------------------------------------------------------- notifications
INSERT INTO notifications (notification_id, customer_id, notification_type, message, created_date, is_read) VALUES
 (1, 1, 'Transaction', 'Данснаас 350,000₮ шилжүүлэг хийгдлээ. Үлдэгдэл: 8,460,000₮', NOW() - INTERVAL '1 day',  false),
 (2, 1, 'Loan',        'Зээлийн төлбөр 2026-12-01-нд төлөгдөнө (712,500₮).',       NOW() - INTERVAL '2 days', false),
 (3, 1, 'Scheduled',   '12-р сарын 7-нд 900,000₮ түрээсийн төлбөр автоматаар төлөгдөнө.', NOW() - INTERVAL '3 days', false),
 (4, 1, 'Security',    'Шинэ төхөөрөмжөөс нэвтэрлээ: Chrome / Windows.',           NOW() - INTERVAL '5 days', true),
 (5, 1, 'Savings',     'Хадгаламжид 5,000,000₮ нэмэгдлээ. Нийт: 15,150,000₮',      NOW() - INTERVAL '30 days', true),
 (6, 2, 'Transaction', '350,000₮ хүлээн авлаа. Үлдэгдэл: 1,975,000₮',              NOW() - INTERVAL '1 day',  false);

-- --------------------------------------------------------- support_tickets
INSERT INTO support_tickets (ticket_id, customer_id, subject, message, created_date, status) VALUES
 (1, 1, 'Картын гүйлгээ баталгаажаагүй', '2026-11-14-ний 450,000₮-ийн онлайн худалдан авалт амжилтгүй болсон ч данснаас хасагдсан байна. Шалгаж өгнө үү.', NOW() - INTERVAL '3 days', 'Open'),
 (2, 1, 'Хадгаламжийн хүү', 'Хадгаламжийн жилийн хүү 11.5% хэвээр байна уу?', NOW() - INTERVAL '20 days', 'Closed'),
 (3, 2, 'Апп-д нэвтрэх боломжгүй', 'Утасны дугаараа сольсон тул OTP ирэхгүй байна.', NOW() - INTERVAL '2 days', 'In Progress');

-- ---------------------------------------------------------- login_history
INSERT INTO login_history (login_history_id, customer_id, login_time, result, device_info) VALUES
 (1, 1, NOW() - INTERVAL '1 day',  'Success', 'Chrome 138 / Windows 11'),
 (2, 1, NOW() - INTERVAL '2 days', 'Success', 'Bank Bus iOS 2.4.1 / iPhone 15'),
 (3, 1, NOW() - INTERVAL '5 days', 'Failed',  'Chrome 137 / Windows 11'),
 (4, 1, NOW() - INTERVAL '5 days', 'Success', 'Chrome 137 / Windows 11'),
 (5, 1, NOW() - INTERVAL '12 days','Success', 'Bank Bus Android 2.3.0 / Galaxy S23'),
 (6, 2, NOW() - INTERVAL '1 day',  'Success', 'Safari 18 / macOS 15'),
 (7, 3, NOW() - INTERVAL '4 days', 'Success', 'Chrome 138 / Windows 10');

-- ------------------------------------------------------ transaction_categories
INSERT INTO transaction_categories (category_id, category_name, description) VALUES
 (1, 'Хүнс',            'Хүнсний дэлгүүр, ресторан'),
 (2, 'Тээвэр',          'Такси, шатахуун, нийтийн тээвэр'),
 (3, 'Орон сууц',       'Түрээс, ус, цахилгаан, дулаан'),
 (4, 'Харилцаа',        'Гар утас, интернет, телевиз'),
 (5, 'Эрүүл мэнд',      'Эмнэлэг, эмийн сан, даатгал'),
 (6, 'Боловсрол',       'Сургалт, ном, хичээлийн хэрэгсэл'),
 (7, 'Худалдан авалт',  'Онлайн дэлгүүр, хувцас'),
 (8, 'Зээлийн төлбөр',  'Зээл, лизинг, картын төлбөр'),
 (9, 'Шилжүүлэг',       'Данс хоорондын шилжүүлэг'),
 (10,'Цалин',           'Ажил олгогчийн цалин, урамшуулал');

-- ------------------------------------------------------------- sequences
SELECT setval(pg_get_serial_sequence('customer', 'customer_id'), (SELECT MAX(customer_id) FROM customer));
SELECT setval(pg_get_serial_sequence('account', 'account_id'), (SELECT MAX(account_id) FROM account));
SELECT setval(pg_get_serial_sequence('cards', 'card_id'), (SELECT MAX(card_id) FROM cards));
SELECT setval(pg_get_serial_sequence('loans', 'loan_id'), (SELECT MAX(loan_id) FROM loans));
SELECT setval(pg_get_serial_sequence('loan_payments', 'loan_payment_id'), (SELECT MAX(loan_payment_id) FROM loan_payments));
SELECT setval(pg_get_serial_sequence('savings', 'savings_id'), (SELECT MAX(savings_id) FROM savings));
SELECT setval(pg_get_serial_sequence('"transaction"', 'transaction_id'), (SELECT MAX(transaction_id) FROM "transaction"));
SELECT setval(pg_get_serial_sequence('transfers', 'transfer_id'), (SELECT MAX(transfer_id) FROM transfers));
SELECT setval(pg_get_serial_sequence('beneficiaries', 'beneficiary_id'), (SELECT MAX(beneficiary_id) FROM beneficiaries));
SELECT setval(pg_get_serial_sequence('bill_payments', 'payment_id'), (SELECT MAX(payment_id) FROM bill_payments));
SELECT setval(pg_get_serial_sequence('income', 'income_id'), (SELECT MAX(income_id) FROM income));
SELECT setval(pg_get_serial_sequence('scheduled_payments', 'scheduled_payment_id'), (SELECT MAX(scheduled_payment_id) FROM scheduled_payments));
SELECT setval(pg_get_serial_sequence('notifications', 'notification_id'), (SELECT MAX(notification_id) FROM notifications));
SELECT setval(pg_get_serial_sequence('support_tickets', 'ticket_id'), (SELECT MAX(ticket_id) FROM support_tickets));
SELECT setval(pg_get_serial_sequence('login_history', 'login_history_id'), (SELECT MAX(login_history_id) FROM login_history));
SELECT setval(pg_get_serial_sequence('transaction_categories', 'category_id'), (SELECT MAX(category_id) FROM transaction_categories));

COMMIT;
