import { Router } from 'express';
import { z } from 'zod';
import { one, q } from '../db';
import { customerId, requireAuth } from '../lib/auth';
import { notify } from '../lib/banking';
import { idParam, notFound, parse, route } from '../lib/http';

export const cardsRouter = Router();

cardsRouter.use(requireAuth);

const prefixes: Record<string, string> = {
  'Visa Debit': '4539',
  'Visa Credit': '4024',
  Mastercard: '5413',
};

/** Luhn шалгалтад нийцсэн 16 оронтой дугаар үүсгэнэ. */
function luhnCardNumber(cardType: string): string {
  const prefix = prefixes[cardType] ?? '4539';
  let body = prefix;
  while (body.length < 15) body += Math.floor(Math.random() * 10);

  let sum = 0;
  for (let index = 0; index < body.length; index += 1) {
    let digit = Number(body[body.length - 1 - index]);
    if (index % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  const check = (10 - (sum % 10)) % 10;
  const digits = `${body}${check}`;
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

cardsRouter.get(
  '/',
  route(async (req, res) => {
    const rows = await q(
      `SELECT c.card_id, c.account_id, c.card_number, c.card_type, c.expiry_date, c.status,
              c.created_date, a.account_number, a.currency, a.balance
         FROM cards c
         JOIN account a ON a.account_id = c.account_id
        WHERE a.customer_id = $1
        ORDER BY c.card_id`,
      [customerId(req)],
    );
    res.json(rows);
  }),
);

cardsRouter.post(
  '/',
  route(async (req, res) => {
    const body = parse(
      z.object({
        accountId: z.number().int().positive(),
        cardType: z.enum(['Visa Debit', 'Visa Credit', 'Mastercard']),
      }),
      req.body,
    );

    const id = customerId(req);
    const account = await one<{ account_number: string }>(
      'SELECT account_number FROM account WHERE account_id = $1 AND customer_id = $2',
      [body.accountId, id],
    );
    if (!account) throw notFound('Данс олдсонгүй');

    const cardNumber = luhnCardNumber(body.cardType);
    const card = await one(
      `INSERT INTO cards (account_id, card_number, card_type, expiry_date, status)
       VALUES ($1, $2, $3, CURRENT_DATE + INTERVAL '4 years', 'Active')
       RETURNING card_id, account_id, card_number, card_type, expiry_date, status, created_date`,
      [body.accountId, cardNumber, body.cardType],
    );

    await notify({ query: q } as never, id, 'Security', `${body.cardType} карт амжилттай захиалагдлаа.`);
    res.status(201).json({ ...(card as object), account_number: account.account_number });
  }),
);

cardsRouter.patch(
  '/:id',
  route(async (req, res) => {
    const id = customerId(req);
    const cardId = idParam(req.params.id, 'Картын ID');
    const body = parse(z.object({ status: z.enum(['Active', 'Blocked', 'Expired']) }), req.body);

    const card = await one(
      `UPDATE cards c
          SET status = $3
         FROM account a
        WHERE c.card_id = $1 AND c.account_id = a.account_id AND a.customer_id = $2
        RETURNING c.card_id, c.account_id, c.card_number, c.card_type, c.expiry_date, c.status`,
      [cardId, id, body.status],
    );
    if (!card) throw notFound('Карт олдсонгүй');
    res.json(card);
  }),
);

cardsRouter.delete(
  '/:id',
  route(async (req, res) => {
    const id = customerId(req);
    const cardId = idParam(req.params.id, 'Картын ID');

    const card = await one<{ card_number: string }>(
      `DELETE FROM cards c
        USING account a
        WHERE c.card_id = $1 AND c.account_id = a.account_id AND a.customer_id = $2
        RETURNING c.card_number`,
      [cardId, id],
    );
    if (!card) throw notFound('Карт олдсонгүй');
    res.json({ ok: true });
  }),
);
