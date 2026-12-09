import { Router } from 'express';
import { one, q } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { idParam, notFound, route } from '../lib/http';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get(
  '/',
  route(async (req, res) => {
    const id = customerId(req);
    const [items, unread] = await Promise.all([
      q(
        `SELECT notification_id, customer_id, notification_type, message, created_date, is_read
           FROM notifications
          WHERE customer_id = $1
          ORDER BY created_date DESC
          LIMIT 100`,
        [id],
      ),
      one<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM notifications WHERE customer_id = $1 AND is_read = false',
        [id],
      ),
    ]);
    res.json({ items, unread: unread?.count ?? 0 });
  }),
);

notificationsRouter.patch(
  '/:id/read',
  route(async (req, res) => {
    const row = await one(
      `UPDATE notifications SET is_read = true
        WHERE notification_id = $1 AND customer_id = $2
        RETURNING notification_id, is_read`,
      [idParam(req.params.id, 'Мэдэгдлийн ID'), customerId(req)],
    );
    if (!row) throw notFound('Мэдэгдэл олдсонгүй');
    res.json(row);
  }),
);

notificationsRouter.post(
  '/read-all',
  route(async (req, res) => {
    await q('UPDATE notifications SET is_read = true WHERE customer_id = $1 AND is_read = false', [
      customerId(req),
    ]);
    res.json({ ok: true });
  }),
);

notificationsRouter.delete(
  '/:id',
  route(async (req, res) => {
    const row = await one(
      'DELETE FROM notifications WHERE notification_id = $1 AND customer_id = $2 RETURNING notification_id',
      [idParam(req.params.id, 'Мэдэгдлийн ID'), customerId(req)],
    );
    if (!row) throw notFound('Мэдэгдэл олдсонгүй');
    res.json({ ok: true });
  }),
);
