import { Router } from 'express';
import { z } from 'zod';
import { one, q, tx } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { loadAccount, money, moveBalance, notify, recordTransaction } from '../lib/banking';
import { idParam, notFound, parse, route } from '../lib/http';

export const incomeRouter = Router();

incomeRouter.use(requireAuth);

incomeRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT i.income_id, i.account_id, i.income_type, i.source_name, i.amount, i.income_date,
              i.description, i.status, a.account_number
         FROM income i
         JOIN account a ON a.account_id = i.account_id
        WHERE a.customer_id = $1
        ORDER BY i.income_date DESC
        LIMIT 50`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

incomeRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        accountId: z.number().int().positive(),
        incomeType: z.string().trim().min(2).max(30),
        sourceName: z.string().trim().max(100).optional(),
        amount: z.number().positive(),
        description: z.string().trim().max(255).optional(),
      }),
      req.body,
    );

    const id = customerId(req);
    const amount = money(body.amount);

    const result = await tx(async (client) => {
      const account = await loadAccount(client, body.accountId, id, { lock: true });
      const balanceAfter = await moveBalance(client, account.account_id, amount);

      await recordTransaction(client, {
        accountId: account.account_id,
        transType: 'Deposit',
        amount,
        description: `${body.incomeType} — ${body.sourceName ?? 'Орлого'}`,
        balanceAfter,
      });

      const income = await client.query(
        `INSERT INTO income (account_id, income_type, source_name, amount, description, status)
         VALUES ($1, $2, $3, $4, $5, 'Completed')
         RETURNING income_id, account_id, income_type, source_name, amount, income_date, description, status`,
        [
          account.account_id,
          body.incomeType,
          body.sourceName ?? null,
          amount.toFixed(2),
          body.description ?? null,
        ],
      );

      await notify(
        client,
        id,
        'Transaction',
        `${body.incomeType} орлого ${amount.toLocaleString('mn-MN')}₮ бүртгэгдлээ. Үлдэгдэл: ${balanceAfter.toLocaleString('mn-MN')}₮`,
      );

      return { ...income.rows[0], balance_after: balanceAfter };
    });

    res.status(201).json(result);
  }),
);

incomeRouter.delete(
  '/:id',
  route(async (req, res) => {
    const row = await one(
      `DELETE FROM income i
        USING account a
        WHERE i.income_id = $1 AND i.account_id = a.account_id AND a.customer_id = $2
        RETURNING i.income_id`,
      [idParam(req.params.id, 'Орлогын ID'), customerId(req)],
    );
    if (!row) throw notFound('Орлого олдсонгүй');
    res.json({ ok: true });
  }),
);
