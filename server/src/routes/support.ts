import { Router } from 'express';
import { z } from 'zod';
import { one, q } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { idParam, notFound, parse, route } from '../lib/http';

export const supportRouter = Router();

supportRouter.use(requireAuth);

supportRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT ticket_id, customer_id, subject, message, created_date, status
         FROM support_tickets
        WHERE customer_id = $1
        ORDER BY created_date DESC`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

supportRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        subject: z.string().trim().min(3).max(120),
        message: z.string().trim().min(10, 'Мессеж 10+ тэмдэгт байх ёстой').max(1000),
      }),
      req.body,
    );

    const row = await one(
      `INSERT INTO support_tickets (customer_id, subject, message, status)
       VALUES ($1, $2, $3, 'Open')
       RETURNING ticket_id, customer_id, subject, message, created_date, status`,
      [customerId(req), body.subject, body.message],
    );
    res.status(201).json(row);
  }),
);

supportRouter.patch(
  '/:id',
  route(async (req, res) => {
    const body = parse(
      z.object({ status: z.enum(['Open', 'In Progress', 'Closed']) }),
      req.body,
    );

    const row = await one(
      `UPDATE support_tickets SET status = $3
        WHERE ticket_id = $1 AND customer_id = $2
        RETURNING ticket_id, customer_id, subject, message, created_date, status`,
      [idParam(req.params.id, 'Хүсэлтийн ID'), customerId(req), body.status],
    );
    if (!row) throw notFound('Хүсэлт олдсонгүй');
    res.json(row);
  }),
);
