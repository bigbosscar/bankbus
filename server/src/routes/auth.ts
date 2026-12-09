import { Router } from 'express';
import { z } from 'zod';
import { q, one, tx } from '../db';
import { customerId, hashPassword, requireAuth, signToken, verifyPassword } from '../lib/auth';
import { ApiError, badRequest, conflict, notFound, route, unauthorized } from '../lib/http';
import { makeReference, notify } from '../lib/banking';

export const authRouter = Router();

const credentials = z.object({
  email: z.string().trim().toLowerCase().email('Имэйл буруу байна'),
  password: z.string().min(8, 'Нууц үг 8+ тэмдэгт байх ёстой'),
});

type CustomerRow = {
  customer_id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  created_date: string;
  verification_status: string | null;
};

const publicColumns = `customer_id, name, email, phone, address, date_of_birth, created_date, verification_status`;

function deviceInfo(header: string | undefined): string {
  const agent = header ?? '';
  const browser = /Edg\//.test(agent)
    ? 'Edge'
    : /Chrome\//.test(agent)
      ? 'Chrome'
      : /Firefox\//.test(agent)
        ? 'Firefox'
        : /Safari\//.test(agent)
          ? 'Safari'
          : 'Тодорхойгүй';
  const os = /Windows/.test(agent)
    ? 'Windows'
    : /Mac OS X/.test(agent)
      ? 'macOS'
      : /Android/.test(agent)
        ? 'Android'
        : /iPhone|iPad/.test(agent)
          ? 'iOS'
          : 'Тодорхойгүй';
  return `${browser} / ${os}`;
}

async function generateAccountNumber(): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const digits = String(Math.floor(10_000_000 + Math.random() * 89_999_999));
    const accountNumber = `50${digits}`;
    const exists = await one('SELECT 1 FROM account WHERE account_number = $1', [accountNumber]);
    if (!exists) return accountNumber;
  }
  throw new ApiError(500, 'Дансны дугаар үүсгэж чадсангүй');
}

authRouter.post(
  '/register',
  route(async (req, res) => {
    const body = credentials
      .extend({
        name: z.string().trim().min(2, 'Нэр 2+ тэмдэгт байх ёстой'),
        phone: z.string().trim().max(20).optional(),
        address: z.string().trim().max(255).optional(),
      })
      .parse(req.body);

    const duplicate = await one('SELECT 1 FROM customer WHERE email = $1', [body.email]);
    if (duplicate) throw conflict('Энэ имэйлээр бүртгэл байна');

    const passwordHash = await hashPassword(body.password);
    const accountNumber = await generateAccountNumber();

    const customer = await tx(async (client) => {
      const { rows } = await client.query<CustomerRow>(
        `INSERT INTO customer (name, email, phone, address, password_hash, verification_status)
         VALUES ($1, $2, $3, $4, $5, 'Verified')
         RETURNING ${publicColumns}`,
        [body.name, body.email, body.phone ?? null, body.address ?? null, passwordHash],
      );
      const created = rows[0];

      await client.query(
        `INSERT INTO account (customer_id, account_number, account_type, balance, currency, status)
         VALUES ($1, $2, 'Харилцах', 0, 'MNT', 'Active')`,
        [created.customer_id, accountNumber],
      );

      await notify(client, created.customer_id, 'Security', `Bank Bus-д тавтай морил, ${created.name}!`);
      return created;
    });

    res.status(201).json({ token: signToken(customer.customer_id), customer });
  }),
);

authRouter.post(
  '/login',
  route(async (req, res) => {
    const body = credentials.parse(req.body);
    const row = await one<CustomerRow & { password_hash: string }>(
      `SELECT ${publicColumns}, password_hash FROM customer WHERE email = $1`,
      [body.email],
    );

    if (!row) throw unauthorized('Имэйл эсвэл нууц үг буруу');

    const ok = await verifyPassword(body.password, row.password_hash);
    await q(
      `INSERT INTO login_history (customer_id, result, device_info) VALUES ($1, $2, $3)`,
      [row.customer_id, ok ? 'Success' : 'Failed', deviceInfo(req.headers['user-agent'])],
    );

    if (!ok) throw unauthorized('Имэйл эсвэл нууц үг буруу');
    if (row.verification_status !== 'Verified' && row.verification_status !== 'Pending') {
      throw badRequest('Бүртгэл баталгаажаагүй байна');
    }

    const { password_hash: _ignored, ...customer } = row;
    res.json({ token: signToken(row.customer_id), customer });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  route(async (req, res) => {
    const customer = await one<CustomerRow>(
      `SELECT ${publicColumns} FROM customer WHERE customer_id = $1`,
      [customerId(req)],
    );
    if (!customer) throw notFound('Хэрэглэгч олдсонгүй');
    res.json(customer);
  }),
);

authRouter.patch(
  '/me',
  requireAuth,
  route(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2).max(100).optional(),
        phone: z.string().trim().max(20).nullable().optional(),
        address: z.string().trim().max(255).nullable().optional(),
        date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
      })
      .parse(req.body);

    const customer = await one<CustomerRow>(
      `UPDATE customer
          SET name = COALESCE($2, name),
              phone = COALESCE($3, phone),
              address = COALESCE($4, address),
              date_of_birth = COALESCE($5::date, date_of_birth)
        WHERE customer_id = $1
        RETURNING ${publicColumns}`,
      [
        customerId(req),
        body.name ?? null,
        body.phone === undefined ? null : body.phone,
        body.address === undefined ? null : body.address,
        body.date_of_birth ?? null,
      ],
    );
    if (!customer) throw notFound('Хэрэглэгч олдсонгүй');
    res.json(customer);
  }),
);

authRouter.patch(
  '/me/password',
  requireAuth,
  route(async (req, res) => {
    const body = z
      .object({
        currentPassword: z.string().min(1, 'Одоогийн нууц үг шаардлагатай'),
        newPassword: z.string().min(8, 'Шинэ нууц үг 8+ тэмдэгт байх ёстой'),
      })
      .parse(req.body);

    const id = customerId(req);
    const row = await one<{ password_hash: string }>(
      'SELECT password_hash FROM customer WHERE customer_id = $1',
      [id],
    );
    if (!row) throw notFound('Хэрэглэгч олдсонгүй');

    const ok = await verifyPassword(body.currentPassword, row.password_hash);
    if (!ok) throw badRequest('Одоогийн нууц үг буруу байна');

    const hash = await hashPassword(body.newPassword);
    await q('UPDATE customer SET password_hash = $2 WHERE customer_id = $1', [id, hash]);
    await q(
      `INSERT INTO notifications (customer_id, notification_type, message) VALUES ($1, 'Security', $2)`,
      [id, `Нууц үг ${makeReference('PWD').slice(-6)} кодын дагуу солигдлоо.`],
    );
    res.json({ ok: true });
  }),
);

authRouter.get(
  '/login-history',
  requireAuth,
  route(async (req, res) => {
    const rows = await q(
      `SELECT login_history_id, login_time, result, device_info
         FROM login_history
        WHERE customer_id = $1
        ORDER BY login_time DESC
        LIMIT 20`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);
