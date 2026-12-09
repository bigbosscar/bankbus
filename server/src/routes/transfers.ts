import { Router } from 'express';
import { z } from 'zod';
import { one, q, tx } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { assertSufficient, loadAccount, makeReference, moveBalance, notify, recordTransaction } from '../lib/banking';
import { badRequest, notFound, parse, route } from '../lib/http';

export const transfersRouter = Router();

transfersRouter.use(requireAuth);

transfersRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT tr.transfer_id, tr.amount, tr.transfer_date, tr.description, tr.status,
              tr.reference_number,
              fa.account_number AS from_account_number,
              ta.account_number AS to_account_number,
              tc.name AS to_customer_name
         FROM transfers tr
         JOIN account fa ON fa.account_id = tr.from_account_id
         JOIN account ta ON ta.account_id = tr.to_account_id
         JOIN customer tc ON tc.customer_id = ta.customer_id
        WHERE fa.customer_id = $1 OR ta.customer_id = $1
        ORDER BY tr.transfer_date DESC
        LIMIT 30`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

transfersRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z
        .object({
          fromAccountId: z.number().int().positive(),
          toAccountId: z.number().int().positive().optional(),
          toAccountNumber: z.string().trim().min(4).max(30).optional(),
          amount: z.number().positive('Дүн 0-ээс их байх ёстой'),
          description: z.string().trim().max(255).optional(),
        })
        .refine((data) => data.toAccountId !== undefined || data.toAccountNumber !== undefined, {
          message: 'Хүлээн авагчийн данс шаардлагатай',
          path: ['toAccountNumber'],
        }),
      req.body,
    );

    const id = customerId(req);
    const amount = Math.round(body.amount * 100) / 100;

    const result = await tx(async (client) => {
      const from = await loadAccount(client, body.fromAccountId, id, { lock: true });
      assertSufficient(from, amount);

      const target = await client.query<{
        account_id: number;
        customer_id: number;
        account_number: string;
        currency: string;
        status: string;
        name: string;
      }>(
        body.toAccountId
          ? `SELECT a.account_id, a.customer_id, a.account_number, a.currency, a.status, c.name
               FROM account a JOIN customer c ON c.customer_id = a.customer_id
              WHERE a.account_id = $1`
          : `SELECT a.account_id, a.customer_id, a.account_number, a.currency, a.status, c.name
               FROM account a JOIN customer c ON c.customer_id = a.customer_id
              WHERE a.account_number = $1`,
        [body.toAccountId ?? body.toAccountNumber],
      );

      const to = target.rows[0];
      if (!to) throw notFound('Хүлээн авагчийн данс олдсонгүй');
      if (to.account_id === from.account_id) throw badRequest('Ижил данс руу шилжүүлэх боломжгүй');
      if (to.currency !== from.currency) throw badRequest('Дансны валют зөрүүтэй байна');
      if (to.status !== 'Active') throw badRequest('Хүлээн авагчийн данс идэвхгүй байна');

      const description =
        body.description?.trim() ||
        `Шилжүүлэг — ${to.name}`;

      const fromBalance = await moveBalance(client, from.account_id, -amount);
      const toBalance = await moveBalance(client, to.account_id, amount);

      await recordTransaction(client, {
        accountId: from.account_id,
        transType: 'Transfer',
        amount,
        description,
        balanceAfter: fromBalance,
      });
      await recordTransaction(client, {
        accountId: to.account_id,
        transType: 'Transfer',
        amount,
        description: `Хүлээн авсан — ${from.account_number}`,
        balanceAfter: toBalance,
      });

      const reference = makeReference('TR');
      const transfer = await client.query(
        `INSERT INTO transfers (from_account_id, to_account_id, amount, description, status, reference_number)
         VALUES ($1, $2, $3, $4, 'Completed', $5)
         RETURNING transfer_id, amount, transfer_date, description, status, reference_number`,
        [from.account_id, to.account_id, amount.toFixed(2), description, reference],
      );

      const format = (value: number) => `${value.toLocaleString('mn-MN')}₮`;
      await notify(
        client,
        from.customer_id,
        'Transaction',
        `Данснаас ${format(amount)} шилжүүлэг хийгдлээ. Үлдэгдэл: ${format(fromBalance)}`,
      );
      await notify(
        client,
        to.customer_id,
        'Transaction',
        `${format(amount)} хүлээн авлаа. Үлдэгдэл: ${format(toBalance)}`,
      );

      return {
        ...transfer.rows[0],
        from_account_number: from.account_number,
        to_account_number: to.account_number,
        to_customer_name: to.name,
        from_balance: fromBalance,
      };
    });

    res.status(201).json(result);
  }),
);
