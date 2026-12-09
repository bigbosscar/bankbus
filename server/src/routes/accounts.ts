import { Router } from 'express';
import { z } from 'zod';
import { one, q, tx } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { badRequest, idParam, notFound, parse, route } from '../lib/http';

export const accountsRouter = Router();

accountsRouter.use(requireAuth);

accountsRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT a.account_id, a.account_number, a.account_type, a.balance, a.currency,
              a.open_date, a.status, a.updated_date,
              (SELECT COUNT(*)::int FROM cards c WHERE c.account_id = a.account_id) AS card_count
         FROM account a
        WHERE a.customer_id = $1
        ORDER BY a.account_id`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

accountsRouter.get(
  '/summary',
  route(async (req, res) => {
    const id = customerId(req);
    const [byCurrency, flow] = await Promise.all([
      q<{ currency: string; balance: number; accounts: number }>(
        `SELECT currency, SUM(balance) AS balance, COUNT(*)::int AS accounts
           FROM account WHERE customer_id = $1
          GROUP BY currency ORDER BY currency`,
        [id],
      ),
      one<{ inflow: number; outflow: number }>(
        `WITH ledger AS (
           SELECT t.trans_date,
                  t.balance_after
                - COALESCE(LAG(t.balance_after) OVER (
                    PARTITION BY t.account_id ORDER BY t.trans_date, t.transaction_id
                  ), 0) AS delta
             FROM "transaction" t
             JOIN account a ON a.account_id = t.account_id
            WHERE a.customer_id = $1 AND a.currency = 'MNT'
         )
         SELECT COALESCE(SUM(GREATEST(delta, 0)), 0) AS inflow,
                COALESCE(SUM(GREATEST(-delta, 0)), 0) AS outflow
           FROM ledger
          WHERE trans_date >= date_trunc('month', CURRENT_DATE)`,
        [id],
      ),
    ]);

    res.json({ byCurrency, monthInflow: flow?.inflow ?? 0, monthOutflow: flow?.outflow ?? 0 });
  }),
);

accountsRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        accountType: z.enum(['Харилцах', 'Хадгаламж', 'Зээлийн']),
        currency: z.enum(['MNT', 'USD', 'EUR']).default('MNT'),
      }),
      req.body,
    );

    const id = customerId(req);
    const account = await tx(async (client) => {
      let accountNumber = '';
      for (let attempt = 0; attempt < 12 && !accountNumber; attempt += 1) {
        const candidate = `50${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
        const exists = await client.query('SELECT 1 FROM account WHERE account_number = $1', [candidate]);
        if (exists.rowCount === 0) accountNumber = candidate;
      }
      if (!accountNumber) throw badRequest('Дансны дугаар үүсгэж чадсангүй');

      const { rows } = await client.query(
        `INSERT INTO account (customer_id, account_number, account_type, balance, currency, status)
         VALUES ($1, $2, $3, 0, $4, 'Active')
         RETURNING account_id, account_number, account_type, balance, currency, open_date, status`,
        [id, accountNumber, body.accountType, body.currency],
      );
      return rows[0];
    });

    res.status(201).json(account);
  }),
);

accountsRouter.get(
  '/:id',
  route(async (req, res) => {
    const id = customerId(req);
    const accountId = idParam(req.params.id, 'Дансны ID');

    const account = await one(
      `SELECT account_id, account_number, account_type, balance, currency, open_date, status,
              updated_date
         FROM account WHERE account_id = $1 AND customer_id = $2`,
      [accountId, id],
    );
    if (!account) throw notFound('Данс олдсонгүй');

    const [cards, transactions] = await Promise.all([
      q('SELECT * FROM cards WHERE account_id = $1 ORDER BY card_id', [accountId]),
      q(
        `SELECT transaction_id, trans_type, amount, trans_date, description, balance_after,
                status, reference_number
           FROM "transaction"
          WHERE account_id = $1
          ORDER BY trans_date DESC, transaction_id DESC
          LIMIT 10`,
        [accountId],
      ),
    ]);

    res.json({ ...(account as object), cards, transactions });
  }),
);

accountsRouter.get(
  '/:id/stats',
  route(async (req, res) => {
    const id = customerId(req);
    const accountId = idParam(req.params.id, 'Дансны ID');

    const account = await one(
      'SELECT 1 FROM account WHERE account_id = $1 AND customer_id = $2',
      [accountId, id],
    );
    if (!account) throw notFound('Данс олдсонгүй');

    const stats = await one<{
      transactions: number;
      inflow: number;
      outflow: number;
      last_activity: string | null;
    }>(
      `WITH ledger AS (
         SELECT t.trans_date,
                t.balance_after - COALESCE(LAG(t.balance_after) OVER (
                  ORDER BY t.trans_date, t.transaction_id), 0) AS delta
           FROM "transaction" t
          WHERE t.account_id = $1
       )
       SELECT COUNT(*)::int AS transactions,
              COALESCE(SUM(GREATEST(delta, 0)), 0) AS inflow,
              COALESCE(SUM(GREATEST(-delta, 0)), 0) AS outflow,
              MAX(trans_date) AS last_activity
         FROM ledger`,
      [accountId],
    );

    res.json(stats);
  }),
);

accountsRouter.patch(
  '/:id',
  route(async (req, res) => {
    const id = customerId(req);
    const accountId = idParam(req.params.id, 'Дансны ID');
    const body = parse(z.object({ status: z.enum(['Active', 'Frozen', 'Closed']) }), req.body);

    const account = await one(
      `UPDATE account SET status = $3, updated_date = NOW()
        WHERE account_id = $1 AND customer_id = $2
        RETURNING account_id, account_number, account_type, balance, currency, status`,
      [accountId, id, body.status],
    );
    if (!account) throw notFound('Данс олдсонгүй');
    res.json(account);
  }),
);
