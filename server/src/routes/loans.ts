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

export const loansRouter = Router();

loansRouter.use(requireAuth);

loansRouter.get(
  '/',
  route(async (req, res) => {
    const id = customerId(req);
    const rows = await q(
      `SELECT l.loan_id, l.principal, l.interest_rate, l.term_months, l.remaining_balance,
              l.start_date, l.status,
              (SELECT COUNT(*)::int FROM loan_payments p WHERE p.loan_id = l.loan_id) AS payment_count,
              (SELECT MAX(p.payment_date) FROM loan_payments p WHERE p.loan_id = l.loan_id) AS last_payment_date,
              (SELECT COALESCE(SUM(p.principal_paid), 0) FROM loan_payments p WHERE p.loan_id = l.loan_id) AS principal_paid,
              (SELECT COALESCE(SUM(p.interest_paid), 0) FROM loan_payments p WHERE p.loan_id = l.loan_id) AS interest_paid
         FROM loans l
        WHERE l.customer_id = $1
        ORDER BY l.loan_id`,
      [id],
    );
    res.json(rows);
  }),
);

loansRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        principal: z.number().positive().max(500_000_000),
        interestRate: z.number().min(0).max(60),
        termMonths: z.number().int().min(1).max(120),
      }),
      req.body,
    );

    const id = customerId(req);
    const loan = await one(
      `INSERT INTO loans (customer_id, principal, interest_rate, term_months, remaining_balance, status)
       VALUES ($1, $2, $3, $4, $2, 'Active')
       RETURNING loan_id, principal, interest_rate, term_months, remaining_balance, start_date, status`,
      [id, body.principal.toFixed(2), body.interestRate.toFixed(2), body.termMonths],
    );

    await notify(
      { query: q } as never,
      id,
      'Loan',
      `Зээлийн хүсэлт зөвшөөрөгдлөө: ${body.principal.toLocaleString('mn-MN')}₮ / ${body.termMonths} сар.`,
    );

    res.status(201).json(loan);
  }),
);

loansRouter.get(
  '/:id',
  route(async (req, res) => {
    const id = customerId(req);
    const loanId = idParam(req.params.id, 'Зээлийн ID');

    const loan = await one(
      `SELECT l.*, c.name AS customer_name
         FROM loans l JOIN customer c ON c.customer_id = l.customer_id
        WHERE l.loan_id = $1 AND l.customer_id = $2`,
      [loanId, id],
    );
    if (!loan) throw notFound('Зээл олдсонгүй');

    const payments = await q(
      `SELECT loan_payment_id, payment_amount, principal_paid, interest_paid, payment_date, status
         FROM loan_payments WHERE loan_id = $1 ORDER BY payment_date DESC`,
      [loanId],
    );

    res.json({ ...(loan as object), payments });
  }),
);

loansRouter.post(
  '/:id/payments',
  route(async (req, res) => {
    const id = customerId(req);
    const loanId = idParam(req.params.id, 'Зээлийн ID');
    const body = parse(
      z.object({ accountId: z.number().int().positive(), amount: z.number().positive() }),
      req.body,
    );

    const payment = await tx(async (client) => {
      const loanResult = await client.query<{
        loan_id: number;
        customer_id: number;
        remaining_balance: number;
        interest_rate: number;
        status: string;
      }>(
        `SELECT loan_id, customer_id, remaining_balance, interest_rate, status
           FROM loans WHERE loan_id = $1 AND customer_id = $2 FOR UPDATE`,
        [loanId, id],
      );
      const loan = loanResult.rows[0];
      if (!loan) throw notFound('Зээл олдсонгүй');
      if (loan.status !== 'Active') throw badRequest('Зээл идэвхгүй байна');

      const account = await loadAccount(client, body.accountId, id, { lock: true });

      const outstanding = money(loan.remaining_balance);
      let amount = money(body.amount);
      if (amount > outstanding) amount = outstanding;
      assertSufficient(account, amount);

      const monthlyInterest = money((outstanding * loan.interest_rate) / 100 / 12);
      const interestPaid = Math.min(monthlyInterest, amount);
      const principalPaid = money(amount - interestPaid);
      const newBalance = money(outstanding - principalPaid);

      const balanceAfter = await moveBalance(client, account.account_id, -amount);
      const transaction = await recordTransaction(client, {
        accountId: account.account_id,
        transType: 'Payment',
        amount,
        description: `Зээлийн төлбөр #${loanId}`,
        balanceAfter,
        loanId,
      });

      await client.query(
        `INSERT INTO loan_payments (loan_id, payment_amount, principal_paid, interest_paid, status)
         VALUES ($1, $2, $3, $4, 'Completed')`,
        [loanId, amount.toFixed(2), principalPaid.toFixed(2), interestPaid.toFixed(2)],
      );

      await client.query(
        `UPDATE loans SET remaining_balance = $2, status = $3 WHERE loan_id = $1`,
        [loanId, newBalance.toFixed(2), newBalance <= 0 ? 'Closed' : 'Active'],
      );

      await notify(
        client,
        id,
        'Loan',
        `Зээлийн төлбөр ${amount.toLocaleString('mn-MN')}₮ төлөгдлөө. Үлдэгдэл: ${newBalance.toLocaleString('mn-MN')}₮`,
      );

      return {
        transaction_id: transaction.transaction_id,
        amount,
        principal_paid: principalPaid,
        interest_paid: interestPaid,
        remaining_balance: newBalance,
        account_balance: balanceAfter,
      };
    });

    res.status(201).json(payment);
  }),
);
