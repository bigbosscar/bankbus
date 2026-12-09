-- Bank_bus — нэмэлт индексүүд
-- ----------------------------------------------------------------------------
-- db/schema.sql нь 14 индекс аль хэдийн үүсгэдэг (account, transaction,
-- transfers, loans, loan_payments, beneficiaries, bill_payments, income,
-- scheduled_payments, notifications, support_tickets, login_history, cards).
-- Энэ файл нь зөвхөн дутуу байгаа, тайлангийн асуулгад хэрэгтэй индексүүдийг
-- нэмнэ. Бүгд IF NOT EXISTS тул давтан ажиллуулж болно.
-- ----------------------------------------------------------------------------

-- 1) Хэрэглэгчийн имэйл нь кандидат түлхүүр: нэг имэйлээр хоёр бүртгэл
--    үүсэхээс сэргийлнэ (аппликейшн түвшний шалгалтыг DB түвшинд бэхжүүлэв).
CREATE UNIQUE INDEX IF NOT EXISTS uq_customer_email ON customer (lower(email));

-- 2) savings.account_id дээр schema.sql индекс үүсгээгүй — хадгаламжийг
--    дансаар холбох, ON DELETE SET NULL шалгахад ашиглагдана.
CREATE INDEX IF NOT EXISTS idx_savings_account ON savings (account_id);

-- 3) "transaction".loan_id нь FK боловч индексгүй. Зээлийн төлбөрийн
--    гүйлгээг олох, loans-ыг устгахад FK шалгахад хэрэгтэй.
CREATE INDEX IF NOT EXISTS idx_transaction_loan ON "transaction" (loan_id);

-- 4) Уншаагүй мэдэгдлийг тоолох хэсэгчилсэн индекс. Дэвтэр дээрх
--    idx_notification_customer (customer_id, created_date) нь жагсаалтад
--    тохиромжтой, харин энэ нь `WHERE is_read = false` тоололд жижиг, хурдан.
CREATE INDEX IF NOT EXISTS idx_notifications_unread
    ON notifications (customer_id)
 WHERE is_read = false;

-- 5) bill_payments.transaction_id нь FK боловч индексгүй байсан. Төлбөрийг
--    гүйлгээтэй холбох, "transaction" мөр устгахад FK шалгахад хэрэгтэй.
--    Ингэснээр БҮХ 17 гадаад түлхүүрийн багана индексжсэн болно
--    (шалгалт: db/index-demo.sql, 5-р хэсэг).
CREATE INDEX IF NOT EXISTS idx_bill_transaction ON bill_payments (transaction_id);

