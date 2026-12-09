import { Router } from 'express';
import { z } from 'zod';
import { one, q, tx } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import {
  assertSufficient,
  loadAccount,
  money,
  moveBalance,
  notify,
  recordTransaction,
} from '../lib/banking';
import { idParam, notFound, parse, route } from '../lib/http';

export const billsRouter = Router();

billsRouter.use(requireAuth);

billsRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT bp.payment_id, bp.account_id, bp.bill_type, bp.provider_name, bp.amount,
              bp.payment_date, bp.status, bp.transaction_id, a.account_number
         FROM bill_payments bp
         JOIN account a ON a.account_id = bp.account_id
        WHERE a.customer_id = $1
        ORDER BY bp.payment_date DESC
        LIMIT 50`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

billsRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        accountId: z.number().int().positive(),
        billType: z.string().trim().min(2).max(30),
        providerName: z.string().trim().max(100).optional(),
        amount: z.number().positive(),
      }),
      req.body,
    );

    const id = customerId(req);
    const amount = money(body.amount);

    const result = await tx(async (client) => {
      const account = await loadAccount(client, body.accountId, id, { lock: true });
      assertSufficient(account, amount);

      const balanceAfter = await moveBalance(client, account.account_id, -amount);
      const transaction = await recordTransaction(client, {
        accountId: account.account_id,
        transType: 'Payment',
        amount,
        description: `${body.billType} — ${body.providerName ?? 'Төлбөр'}`,
        balanceAfter,
      });

      const payment = await client.query(
        `INSERT INTO bill_payments (account_id, bill_type, provider_name, amount, status, transaction_id)
         VALUES ($1, $2, $3, $4, 'Completed', $5)
         RETURNING payment_id, account_id, bill_type, provider_name, amount, payment_date, status`,
        [account.account_id, body.billType, body.providerName ?? null, amount.toFixed(2), transaction.transaction_id],
      );

      await notify(
        client,
        id,
        'Transaction',
        `${body.billType} төлбөр ${amount.toLocaleString('mn-MN')}₮ төлөгдлөө. Үлдэгдэл: ${balanceAfter.toLocaleString('mn-MN')}₮`,
      );

      return { ...payment.rows[0], balance_after: balanceAfter };
    });

    res.status(201).json(result);
  }),
);

billsRouter.delete(
  '/:id',
  route(async (req, res) => {
    const payment = await one(
      `DELETE FROM bill_payments bp
        USING account a
        WHERE bp.payment_id = $1 AND bp.account_id = a.account_id AND a.customer_id = $2
        RETURNING bp.payment_id`,
      [idParam(req.params.id, 'Төлбөрийн ID'), customerId(req)],
    );
    if (!payment) throw notFound('Төлбөр олдсонгүй');
    res.json({ ok: true });
  }),
);
