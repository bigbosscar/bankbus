import { Router } from 'express';
import { one, q } from '../db';
import { requireAuth } from '../lib/auth';
import { customerId } from '../lib/auth';
import { route } from '../lib/http';

export const dashboardRouter = Router();

/** Гүйлгээний үлдэгдлийн өөрчлөлтөөр орлого/зарлагыг тооцно. */
const ledgerDelta = `
  WITH ledger AS (
    SELECT t.account_id,
           t.trans_date,
           t.description,
           t.balance_after
             - COALESCE(LAG(t.balance_after) OVER (
                 PARTITION BY t.account_id ORDER BY t.trans_date, t.transaction_id
               ), 0) AS delta
      FROM "transaction" t
      JOIN account a ON a.account_id = t.account_id
     WHERE a.customer_id = $1
  )
`;

dashboardRouter.get(
  '/',
  requireAuth,
  route(async (req, res) => {
    const id = customerId(req);

    const [accounts, customer, monthly, expenses, recent, scheduled, unread] = await Promise.all([
      q(
        `SELECT a.account_id, a.account_number, a.account_type, a.balance, a.currency,
                a.status, a.open_date,
                (SELECT COUNT(*)::int FROM cards c WHERE c.account_id = a.account_id) AS card_count
           FROM account a
          WHERE a.customer_id = $1
          ORDER BY a.account_id`,
        [id],
      ),
      one(
        `SELECT customer_id, name, email, verification_status FROM customer WHERE customer_id = $1`,
        [id],
      ),
      q<{ month: string; inflow: number; outflow: number }>(
        `${ledgerDelta}
         SELECT to_char(date_trunc('month', trans_date), 'YYYY-MM') AS month,
                COALESCE(SUM(GREATEST(delta, 0)), 0) AS inflow,
                COALESCE(SUM(GREATEST(-delta, 0)), 0) AS outflow
           FROM ledger
          WHERE trans_date >= date_trunc('month', CURRENT_DATE) - INTERVAL '5 months'
          GROUP BY 1
          ORDER BY 1`,
        [id],
      ),
      q<{ category: string; amount: number }>(
        `${ledgerDelta}
         SELECT CASE
                  WHEN description ILIKE '%Хүнсний%' THEN 'Хүнс'
                  WHEN description ILIKE '%түрээс%' OR description ILIKE '%Ус%'
                       OR description ILIKE '%Цахилгаан%' OR description ILIKE '%дулаан%' THEN 'Орон сууц'
                  WHEN description ILIKE '%интернет%' OR description ILIKE '%утас%'
                       OR description ILIKE '%Телевиз%' THEN 'Харилцаа'
                  WHEN description ILIKE '%Даатгал%' THEN 'Эрүүл мэнд'
                  WHEN description ILIKE '%сургалт%' OR description ILIKE '%ном%' THEN 'Боловсрол'
                  WHEN description ILIKE '%худалдан%' OR description ILIKE '%Шоппи%' THEN 'Худалдан авалт'
                  WHEN description ILIKE '%Зээл%' THEN 'Зээлийн төлбөр'
                  WHEN description ILIKE '%шилжүүлэг%' THEN 'Шилжүүлэг'
                  ELSE 'Бусад'
                END AS category,
                SUM(-delta) AS amount
           FROM ledger
          WHERE delta < 0 AND trans_date >= CURRENT_DATE - INTERVAL '90 days'
          GROUP BY 1
          ORDER BY amount DESC`,
        [id],
      ),
      q(
        `SELECT t.transaction_id, t.account_id, a.account_number, t.trans_type, t.amount,
                t.trans_date, t.description, t.balance_after, t.status, t.reference_number
           FROM "transaction" t
           JOIN account a ON a.account_id = t.account_id
          WHERE a.customer_id = $1
          ORDER BY t.trans_date DESC, t.transaction_id DESC
          LIMIT 6`,
        [id],
      ),
      q(
        `SELECT sp.scheduled_payment_id, sp.recipient_name, sp.amount, sp.scheduled_date,
                sp.frequency, sp.status, a.account_number
           FROM scheduled_payments sp
           JOIN account a ON a.account_id = sp.account_id
          WHERE a.customer_id = $1 AND sp.status = 'Scheduled'
          ORDER BY sp.scheduled_date ASC
          LIMIT 5`,
        [id],
      ),
      one<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM notifications WHERE customer_id = $1 AND is_read = false',
        [id],
      ),
    ]);

    const totals = accounts.reduce<Record<string, number>>((acc, row) => {
      const account = row as { currency: string; balance: number };
      acc[account.currency] = (acc[account.currency] ?? 0) + Number(account.balance);
      return acc;
    }, {});

    const months: { month: string; inflow: number; outflow: number }[] = [];
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - index);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const found = monthly.find((row) => row.month === key);
      months.push({ month: key, inflow: found?.inflow ?? 0, outflow: found?.outflow ?? 0 });
    }

    res.json({
      customer,
      totals,
      accounts,
      monthly: months,
      expenses,
      recentTransactions: recent,
      scheduled,
      unreadNotifications: unread?.count ?? 0,
    });
  }),
);
