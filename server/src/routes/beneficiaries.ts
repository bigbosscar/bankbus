import { Router } from 'express';
import { z } from 'zod';
import { one, q } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { idParam, notFound, parse, route } from '../lib/http';

export const beneficiariesRouter = Router();

beneficiariesRouter.use(requireAuth);

const payload = z.object({
  beneficiaryName: z.string().trim().min(2).max(100),
  accountNumber: z.string().trim().min(4).max(30),
  bankName: z.string().trim().min(2).max(100),
});

beneficiariesRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT beneficiary_id, customer_id, beneficiary_name, account_number, bank_name, created_date
         FROM beneficiaries
        WHERE customer_id = $1
        ORDER BY beneficiary_name`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

beneficiariesRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(payload, req.body);
    const row = await one(
      `INSERT INTO beneficiaries (customer_id, beneficiary_name, account_number, bank_name)
       VALUES ($1, $2, $3, $4)
       RETURNING beneficiary_id, customer_id, beneficiary_name, account_number, bank_name, created_date`,
      [customerId(req), body.beneficiaryName, body.accountNumber, body.bankName],
    );
    res.status(201).json(row);
  }),
);

beneficiariesRouter.patch(
  '/:id',
  route(async (req, res) => {
    const body = parse(payload.partial(), req.body);
    const row = await one(
      `UPDATE beneficiaries
          SET beneficiary_name = COALESCE($3, beneficiary_name),
              account_number = COALESCE($4, account_number),
              bank_name = COALESCE($5, bank_name)
        WHERE beneficiary_id = $1 AND customer_id = $2
        RETURNING beneficiary_id, customer_id, beneficiary_name, account_number, bank_name, created_date`,
      [
        idParam(req.params.id, 'Хүлээн авагчийн ID'),
        customerId(req),
        body.beneficiaryName ?? null,
        body.accountNumber ?? null,
        body.bankName ?? null,
      ],
    );
    if (!row) throw notFound('Хүлээн авагч олдсонгүй');
    res.json(row);
  }),
);

beneficiariesRouter.delete(
  '/:id',
  route(async (req, res) => {
    const row = await one(
      'DELETE FROM beneficiaries WHERE beneficiary_id = $1 AND customer_id = $2 RETURNING beneficiary_id',
      [idParam(req.params.id, 'Хүлээн авагчийн ID'), customerId(req)],
    );
    if (!row) throw notFound('Хүлээн авагч олдсонгүй');
    res.json({ ok: true });
  }),
);
