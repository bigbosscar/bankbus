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

export const scheduledRouter = Router();

scheduledRouter.use(requireAuth);

scheduledRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT sp.scheduled_payment_id, sp.account_id, sp.recipient_name, sp.amount,
              sp.scheduled_date, sp.frequency, sp.status, a.account_number
         FROM scheduled_payments sp
         JOIN account a ON a.account_id = sp.account_id
        WHERE a.customer_id = $1
        ORDER BY sp.scheduled_date ASC`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

scheduledRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        accountId: z.number().int().positive(),
        recipientName: z.string().trim().min(2).max(100),
        amount: z.number().positive(),
        scheduledDate: z.string().min(10),
        frequency: z.enum(['Сар бүр', 'Долоо хоног бүр', 'Жил бүр', 'Нэг удаа']),
      }),
      req.body,
    );

    const id = customerId(req);
    const account = await one(
      'SELECT 1 FROM account WHERE account_id = $1 AND customer_id = $2',
      [body.accountId, id],
    );
    if (!account) throw notFound('Данс олдсонгүй');

    const row = await one(
      `INSERT INTO scheduled_payments (account_id, recipient_name, amount, scheduled_date, frequency, status)
       VALUES ($1, $2, $3, $4::timestamptz, $5, 'Scheduled')
       RETURNING scheduled_payment_id, account_id, recipient_name, amount, scheduled_date, frequency, status`,
      [body.accountId, body.recipientName, money(body.amount).toFixed(2), body.scheduledDate, body.frequency],
    );
    res.status(201).json(row);
  }),
);

scheduledRouter.patch(
  '/:id',
  route(async (req, res) => {
    const body = parse(
      z.object({
        recipientName: z.string().trim().min(2).max(100).optional(),
        amount: z.number().positive().optional(),
        scheduledDate: z.string().min(10).optional(),
        frequency: z.enum(['Сар бүр', 'Долоо хоног бүр', 'Жил бүр', 'Нэг удаа']).optional(),
        status: z.enum(['Scheduled', 'Completed', 'Cancelled']).optional(),
      }),
      req.body,
    );

    const row = await one(
      `UPDATE scheduled_payments sp
          SET recipient_name = COALESCE($3, sp.recipient_name),
              amount = COALESCE($4, sp.amount),
              scheduled_date = COALESCE($5::timestamptz, sp.scheduled_date),
              frequency = COALESCE($6, sp.frequency),
              status = COALESCE($7, sp.status)
         FROM account a
        WHERE sp.scheduled_payment_id = $1 AND sp.account_id = a.account_id AND a.customer_id = $2
        RETURNING sp.scheduled_payment_id, sp.account_id, sp.recipient_name, sp.amount,
                  sp.scheduled_date, sp.frequency, sp.status`,
      [
        idParam(req.params.id, 'Товлосон төлбөрийн ID'),
        customerId(req),
        body.recipientName ?? null,
        body.amount !== undefined ? money(body.amount).toFixed(2) : null,
        body.scheduledDate ?? null,
        body.frequency ?? null,
        body.status ?? null,
      ],
    );
    if (!row) throw notFound('Товлосон төлбөр олдсонгүй');
    res.json(row);
  }),
);

scheduledRouter.delete(
  '/:id',
  route(async (req, res) => {
    const row = await one(
      `DELETE FROM scheduled_payments sp
        USING account a
        WHERE sp.scheduled_payment_id = $1 AND sp.account_id = a.account_id AND a.customer_id = $2
        RETURNING sp.scheduled_payment_id`,
      [idParam(req.params.id, 'Товлосон төлбөрийн ID'), customerId(req)],
    );
    if (!row) throw notFound('Товлосон төлбөр олдсонгүй');
    res.json({ ok: true });
  }),
);

scheduledRouter.post(
  '/:id/execute',
  route(async (req, res) => {
    const id = customerId(req);
    const scheduledId = idParam(req.params.id, 'Товлосон төлбөрийн ID');

    const result = await tx(async (client) => {
      const lookup = await client.query<{
        scheduled_payment_id: number;
        account_id: number;
        recipient_name: string;
        amount: number;
        frequency: string;
        status: string;
        scheduled_date: string;
      }>(
        `SELECT sp.scheduled_payment_id, sp.account_id, sp.recipient_name, sp.amount, sp.frequency,
                sp.status, sp.scheduled_date
           FROM scheduled_payments sp
           JOIN account a ON a.account_id = sp.account_id
          WHERE sp.scheduled_payment_id = $1 AND a.customer_id = $2
          FOR UPDATE OF sp`,
        [scheduledId, id],
      );
      const scheduled = lookup.rows[0];
      if (!scheduled) throw notFound('Товлосон төлбөр олдсонгүй');
      if (scheduled.status !== 'Scheduled') throw new Error('Төлбөр аль хэдийн гүйцэтгэгдсэн');

      const amount = money(scheduled.amount);
      const account = await loadAccount(client, scheduled.account_id, id, { lock: true });
      assertSufficient(account, amount);

      const balanceAfter = await moveBalance(client, account.account_id, -amount);
      await recordTransaction(client, {
        accountId: account.account_id,
        transType: 'Payment',
        amount,
        description: `Товлосон төлбөр — ${scheduled.recipient_name}`,
        balanceAfter,
      });

      await client.query(
        `UPDATE scheduled_payments SET status = 'Completed' WHERE scheduled_payment_id = $1`,
        [scheduledId],
      );

      if (scheduled.frequency !== 'Нэг удаа') {
        const interval =
          scheduled.frequency === 'Сар бүр'
            ? '1 month'
            : scheduled.frequency === 'Долоо хоног бүр'
              ? '7 days'
              : '1 year';
        await client.query(
          `INSERT INTO scheduled_payments (account_id, recipient_name, amount, scheduled_date, frequency, status)
           VALUES ($1, $2, $3, $4::timestamptz + INTERVAL '${interval}', $5, 'Scheduled')`,
          [
            scheduled.account_id,
            scheduled.recipient_name,
            amount.toFixed(2),
            scheduled.scheduled_date,
            scheduled.frequency,
          ],
        );
      }

      await notify(
        client,
        id,
        'Scheduled',
        `Товлосон төлбөр ${amount.toLocaleString('mn-MN')}₮ гүйцэтгэгдлээ (${scheduled.recipient_name}).`,
      );

      return { ok: true, balance_after: balanceAfter };
    });

    res.json(result);
  }),
);
