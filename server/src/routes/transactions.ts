import { Router } from 'express';
import { z } from 'zod';
import { one, q } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { idParam, intQuery, parse, route } from '../lib/http';

export const transactionsRouter = Router();

transactionsRouter.use(requireAuth);

transactionsRouter.get(
  '/summary',
  route(async (req, res) => {
    const id = customerId(req);

    const [flow, byType] = await Promise.all([
      one<{ inflow: number; outflow: number; count: number }>(
        `WITH ledger AS (
           SELECT t.trans_date,
                  t.balance_after - COALESCE(LAG(t.balance_after) OVER (
                    PARTITION BY t.account_id ORDER BY t.trans_date, t.transaction_id), 0) AS delta
             FROM "transaction" t
             JOIN account a ON a.account_id = t.account_id
            WHERE a.customer_id = $1
         )
         SELECT COALESCE(SUM(GREATEST(delta, 0)), 0) AS inflow,
                COALESCE(SUM(GREATEST(-delta, 0)), 0) AS outflow,
                COUNT(*)::int AS count
           FROM ledger
          WHERE trans_date >= date_trunc('month', CURRENT_DATE)`,
        [id],
      ),
      q<{ trans_type: string; amount: number; count: number }>(
        `SELECT t.trans_type, SUM(t.amount) AS amount, COUNT(*)::int AS count
           FROM "transaction" t
           JOIN account a ON a.account_id = t.account_id
          WHERE a.customer_id = $1
            AND t.trans_date >= date_trunc('month', CURRENT_DATE)
          GROUP BY t.trans_type
          ORDER BY amount DESC`,
        [id],
      ),
    ]);

    res.json({ ...flow, byType });
  }),
);

transactionsRouter.get(
  '/',
  route(async (req, res) => {
    const id = customerId(req);
    const limit = intQuery(req.query.limit, 20, 1, 100);
    const offset = intQuery(req.query.offset, 0, 0, 100_000);

    const conditions: string[] = ['a.customer_id = $1'];
    const params: unknown[] = [id];

    const accountFilter = req.query.accountId ? idParam(String(req.query.accountId), 'Дансны ID') : null;
    if (accountFilter) {
      params.push(accountFilter);
      conditions.push(`t.account_id = $${params.length}`);
    }

    if (typeof req.query.type === 'string' && req.query.type.trim()) {
      params.push(req.query.type.trim());
      conditions.push(`t.trans_type = $${params.length}`);
    }

    if (typeof req.query.from === 'string' && req.query.from) {
      params.push(req.query.from);
      conditions.push(`t.trans_date >= $${params.length}::date`);
    }

    if (typeof req.query.to === 'string' && req.query.to) {
      params.push(req.query.to);
      conditions.push(`t.trans_date < ($${params.length}::date + INTERVAL '1 day')`);
    }

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      params.push(`%${req.query.q.trim()}%`);
      conditions.push(
        `(t.description ILIKE $${params.length} OR t.reference_number ILIKE $${params.length})`,
      );
    }

    const where = conditions.join(' AND ');

    const [total, items] = await Promise.all([
      one<{ count: number }>(
        `SELECT COUNT(*)::int AS count
           FROM "transaction" t
           JOIN account a ON a.account_id = t.account_id
          WHERE ${where}`,
        params,
      ),
      q(
        `SELECT t.transaction_id, t.account_id, a.account_number, t.trans_type, t.amount,
                t.trans_date, t.description, t.balance_after, t.status, t.reference_number
           FROM "transaction" t
           JOIN account a ON a.account_id = t.account_id
          WHERE ${where}
          ORDER BY t.trans_date DESC, t.transaction_id DESC
          LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);

    res.json({ items, total: total?.count ?? 0, limit, offset });
  }),
);

transactionsRouter.get(
  '/:id',
  route(async (req, res) => {
    const transaction = await one(
      `SELECT t.*, a.account_number
         FROM "transaction" t
         JOIN account a ON a.account_id = t.account_id
        WHERE t.transaction_id = $1 AND a.customer_id = $2`,
      [idParam(req.params.id, 'Гүйлгээний ID'), customerId(req)],
    );
    res.json(transaction);
  }),
);
