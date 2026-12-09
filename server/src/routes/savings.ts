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
import { badRequest, idParam, notFound, parse, route } from '../lib/http';

export const savingsRouter = Router();

savingsRouter.use(requireAuth);

async function loadSavings(customerIdValue: number, savingsId: number) {
  const savings = await one<{
    savings_id: number;
    account_id: number | null;
    saved_amount: number;
    goal_amount: number | null;
    interest_rate: number | null;
    status: string;
    account_number: string | null;
  }>(
    `SELECT s.savings_id, s.account_id, s.saved_amount, s.goal_amount, s.interest_rate, s.status,
            a.account_number
       FROM savings s
       LEFT JOIN account a ON a.account_id = s.account_id
      WHERE s.savings_id = $1 AND a.customer_id = $2`,
    [savingsId, customerIdValue],
  );
  if (!savings) throw notFound('Хадгаламж олдсонгүй');
  if (!savings.account_id) throw badRequest('Хадгаламжид данс холбогдоогүй байна');
  return savings as typeof savings & { account_id: number };
}

savingsRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT s.savings_id, s.account_id, s.saved_amount, s.goal_amount, s.interest_rate,
              s.start_date, s.maturity_date, s.last_interest_date, s.status,
              a.account_number, a.currency
         FROM savings s
         LEFT JOIN account a ON a.account_id = s.account_id
        WHERE a.customer_id = $1
        ORDER BY s.savings_id`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

savingsRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        accountId: z.number().int().positive(),
        goalAmount: z.number().positive(),
        interestRate: z.number().min(0).max(30).optional(),
        maturityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      }),
      req.body,
    );

    const id = customerId(req);
    const account = await one(
      'SELECT 1 FROM account WHERE account_id = $1 AND customer_id = $2',
      [body.accountId, id],
    );
    if (!account) throw notFound('Данс олдсонгүй');

    const savings = await one(
      `INSERT INTO savings (account_id, saved_amount, goal_amount, interest_rate, maturity_date, status)
       VALUES ($1, 0, $2, $3, $4::date, 'Active')
       RETURNING savings_id, account_id, saved_amount, goal_amount, interest_rate,
                 start_date, maturity_date, status`,
      [body.accountId, body.goalAmount.toFixed(2), body.interestRate ?? 9, body.maturityDate ?? null],
    );

    res.status(201).json(savings);
  }),
);

savingsRouter.post(
  '/:id/deposit',
  route(async (req, res) => {
    const id = customerId(req);
    const savingsId = idParam(req.params.id, 'Хадгаламжийн ID');
    const body = parse(
      z.object({ amount: z.number().positive(), fromAccountId: z.number().int().positive() }),
      req.body,
    );
    const amount = money(body.amount);

    const result = await tx(async (client) => {
      const savings = await loadSavings(id, savingsId);
      const from = await loadAccount(client, body.fromAccountId, id, { lock: true });
      const target = await loadAccount(client, savings.account_id, id, { lock: true });

      if (from.currency !== target.currency) throw badRequest('Валют зөрүүтэй байна');
      if (from.account_id === target.account_id) throw badRequest('Ижил данс руу хадгалах боломжгүй');
      assertSufficient(from, amount, 'Дансны үлдэгдэл');

      const fromBalance = await moveBalance(client, from.account_id, -amount);
      const toBalance = await moveBalance(client, target.account_id, amount);

      await recordTransaction(client, {
        accountId: from.account_id,
        transType: 'Transfer',
        amount,
        description: `Хадгаламж руу шилжүүлэг #${savingsId}`,
        balanceAfter: fromBalance,
      });
      await recordTransaction(client, {
        accountId: target.account_id,
        transType: 'Deposit',
        amount,
        description: `Хадгаламжийн нэмэлт #${savingsId}`,
        balanceAfter: toBalance,
      });

      const updated = await client.query<{ saved_amount: number }>(
        `UPDATE savings SET saved_amount = saved_amount + $2 WHERE savings_id = $1
         RETURNING saved_amount`,
        [savingsId, amount.toFixed(2)],
      );

      await notify(
        client,
        id,
        'Savings',
        `Хадгаламжид ${amount.toLocaleString('mn-MN')}₮ нэмэгдлээ. Нийт: ${Number(
          updated.rows[0].saved_amount,
        ).toLocaleString('mn-MN')}₮`,
      );

      return { saved_amount: Number(updated.rows[0].saved_amount), account_balance: fromBalance };
    });

    res.status(201).json(result);
  }),
);

savingsRouter.post(
  '/:id/withdraw',
  route(async (req, res) => {
    const id = customerId(req);
    const savingsId = idParam(req.params.id, 'Хадгаламжийн ID');
    const body = parse(
      z.object({ amount: z.number().positive(), toAccountId: z.number().int().positive() }),
      req.body,
    );
    const amount = money(body.amount);

    const result = await tx(async (client) => {
      const savings = await loadSavings(id, savingsId);
      if (savings.status !== 'Active') throw badRequest('Хадгаламж идэвхгүй байна');
      if (money(savings.saved_amount) < amount) throw badRequest('Хадгаламжийн үлдэгдэл хүрэлцэхгүй');

      const source = await loadAccount(client, savings.account_id, id, { lock: true });
      const target = await loadAccount(client, body.toAccountId, id, { lock: true });
      assertSufficient(source, amount, 'Хадгаламжийн дансны үлдэгдэл');

      const fromBalance = await moveBalance(client, source.account_id, -amount);
      const toBalance = await moveBalance(client, target.account_id, amount);

      await recordTransaction(client, {
        accountId: source.account_id,
        transType: 'Withdrawal',
        amount,
        description: `Хадгаламжаас гаргалт #${savingsId}`,
        balanceAfter: fromBalance,
      });
      await recordTransaction(client, {
        accountId: target.account_id,
        transType: 'Deposit',
        amount,
        description: `Хадгаламжаас хүлээн авсан #${savingsId}`,
        balanceAfter: toBalance,
      });

      const updated = await client.query<{ saved_amount: number }>(
        `UPDATE savings SET saved_amount = saved_amount - $2 WHERE savings_id = $1
         RETURNING saved_amount`,
        [savingsId, amount.toFixed(2)],
      );

      await notify(
        client,
        id,
        'Savings',
        `Хадгаламжаас ${amount.toLocaleString('mn-MN')}₮ гаргалаа. Үлдэгдэл: ${Number(
          updated.rows[0].saved_amount,
        ).toLocaleString('mn-MN')}₮`,
      );

      return { saved_amount: Number(updated.rows[0].saved_amount), account_balance: toBalance };
    });

    res.status(201).json(result);
  }),
);
