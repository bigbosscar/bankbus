-- ============================================================================
-- Bank_bus — өгөгдлийн бүрэн бүтэн байдлын шалгалт (integrity checks)
-- ----------------------------------------------------------------------------
-- Зорилго: FK, UNIQUE зэрэг хязгаарлалтууд шалгаж чадахгүй БИЗНЕС дүрмүүдийг
-- шалгана. Жишээ нь "үлдэгдэл сөрөг байж болохгүй", "зээлийн үлдэгдэл үндсэн
-- дүнгээс их байж болохгүй". Шалгалт бүр ЗӨРЧЛИЙН ТОО буцаана:
--
--     0 гэсэн утга  =  зөрчил байхгүй  →  дүрэм биелж байна (зөв хариулт)
--     0-ээс их утга =  тухайн дүрэм зөрөгдсөн мөр байна
--
-- Хоосон/тэг үр дүн нь алдаа биш — "ийм зөрчил байхгүй" гэсэн зөв хариулт.
--
-- Ажиллуулах:
--   psql -d bank_bus -f db/consistency-checks.sql
--   node scripts/run-checks.mjs       (үр дүнг docs/PROJECT-REPORT.md-д буулгана)
-- ============================================================================

\pset border 2
\pset pager off

CREATE OR REPLACE TEMP VIEW v_integrity_checks AS
WITH checks AS (

    -- 1) Гүйлгээний дүн үргэлж эерэг байх
    SELECT 1 AS no,
           '"transaction".amount > 0' AS rule,
           (SELECT COUNT(*) FROM "transaction" WHERE amount <= 0) AS violations

    -- 2) Шилжүүлэг, төлбөр, орлогын дүн эерэг байх
    UNION ALL
    SELECT 2,
           'transfers / bill_payments / income.amount > 0',
           (SELECT COUNT(*) FROM transfers       WHERE amount <= 0)
         + (SELECT COUNT(*) FROM bill_payments   WHERE amount <= 0)
         + (SELECT COUNT(*) FROM income          WHERE amount <= 0)

    -- 3) Дансны үлдэгдэл сөрөг байж болохгүй
    UNION ALL
    SELECT 3,
           'account.balance >= 0',
           (SELECT COUNT(*) FROM account WHERE balance < 0)

    -- 4) Гүйлгээний дараах үлдэгдэл сөрөг байж болохгүй
    UNION ALL
    SELECT 4,
           '"transaction".balance_after >= 0',
           (SELECT COUNT(*) FROM "transaction" WHERE balance_after < 0)

    -- 5) Зээлийн үлдэгдэл үндсэн дүнгээс их байж болохгүй
    UNION ALL
    SELECT 5,
           'loans.remaining_balance <= loans.principal',
           (SELECT COUNT(*) FROM loans WHERE remaining_balance > principal)

    -- 6) Хадгаламжийн хуримтлал зорилтот дүнгээс их байж болохгүй
    UNION ALL
    SELECT 6,
           'savings.saved_amount <= savings.goal_amount',
           (SELECT COUNT(*) FROM savings
             WHERE goal_amount IS NOT NULL AND saved_amount > goal_amount)

    -- 7) Зээлийн төлбөр нь үндсэн + хүүгийн нийлбэртэй тэнцүү байх
    UNION ALL
    SELECT 7,
           'loan_payments.payment_amount = principal_paid + interest_paid',
           (SELECT COUNT(*) FROM loan_payments
             WHERE payment_amount <> principal_paid + interest_paid)

    -- 8) Шилжүүлгийн илгээгч ба хүлээн авагч данс ялгаатай байх
    UNION ALL
    SELECT 8,
           'transfers.from_account_id <> transfers.to_account_id',
           (SELECT COUNT(*) FROM transfers WHERE from_account_id = to_account_id)

    -- 9) reference_number хоёр дэвтэр хооронд давхцахгүй байх
    UNION ALL
    SELECT 9,
           'reference_number давхардаагүй (transaction ∪ transfers)',
           (SELECT COUNT(*) FROM (
                SELECT reference_number
                  FROM (
                        SELECT reference_number FROM "transaction" WHERE reference_number IS NOT NULL
                        UNION ALL
                        SELECT reference_number FROM transfers     WHERE reference_number IS NOT NULL
                       ) all_refs
                 GROUP BY reference_number
                HAVING COUNT(*) > 1
            ) duplicated)

    -- 10) Мөнгөтэй хадгаламж дансгүй үлдэхгүй байх
    UNION ALL
    SELECT 10,
           'savings.account_id IS NOT NULL OR saved_amount = 0',
           (SELECT COUNT(*) FROM savings
             WHERE account_id IS NULL AND saved_amount > 0)
)
SELECT no, rule, violations FROM checks;

SELECT no                                AS "№",
       rule                              AS "Бизнес дүрэм",
       violations                        AS "Зөрчил",
       CASE WHEN violations = 0 THEN 'OK'
            ELSE 'ЗӨРЧИЛ' END            AS "Төлөв"
  FROM v_integrity_checks
 ORDER BY no;

-- Ерөнхий дүгнэлт: бүх шалгалтын зөрчлийн нийлбэр
SELECT COUNT(*)                     AS "Шалгалтын тоо",
       SUM(violations)              AS "Нийт зөрчил",
       CASE WHEN SUM(violations) = 0
            THEN 'PASS — бүх бизнес дүрэм биелж байна'
            ELSE 'FAIL — дээрх зөрчлийг заана уу' END AS "Дүгнэлт"
  FROM v_integrity_checks;

DROP VIEW v_integrity_checks;
