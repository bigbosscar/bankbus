import type pg from 'pg';
import { badRequest, notFound } from './http';

type Client = pg.PoolClient | pg.Pool;

export interface AccountRow {
  account_id: number;
  customer_id: number;
  account_number: string;
  account_type: string;
  balance: number;
  currency: string;
  status: string;
}

/** TX-20261209-A1B2C3 хэлбэрийн өвөрмөц дугаар. */
export function makeReference(prefix: string): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('');
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${stamp}-${random}`;
}

/** Дансыг эзэмшигчээр нь шалгаж уншина. */
export async function loadAccount(
  client: Client,
  accountId: number,
  customerId: number,
  options: { lock?: boolean; allowInactive?: boolean } = {},
): Promise<AccountRow> {
  const lock = options.lock ? ' FOR UPDATE' : '';
  const { rows } = await client.query<AccountRow>(
    `SELECT account_id, customer_id, account_number, account_type, balance, currency, status
       FROM account
      WHERE account_id = $1 AND customer_id = $2${lock}`,
    [accountId, customerId],
  );

  const account = rows[0];
  if (!account) throw notFound('Данс олдсонгүй');

  if (!options.allowInactive) {
    if (account.status === 'Frozen') throw badRequest('Данс царцсан байна');
    if (account.status === 'Closed') throw badRequest('Данс хаагдсан байна');
  }

  return account;
}

/** Үлдэгдлийг өөрчилж, шинэ үлдэгдлийг буцаана. */
export async function moveBalance(
  client: Client,
  accountId: number,
  delta: number,
): Promise<number> {
  const { rows } = await client.query<{ balance: number }>(
    `UPDATE account
        SET balance = balance + $1, updated_date = NOW()
      WHERE account_id = $2
      RETURNING balance`,
    [delta.toFixed(2), accountId],
  );
  return Number(rows[0].balance);
}

export interface RecordTransactionInput {
  accountId: number;
  transType: string;
  amount: number;
  description?: string | null;
  balanceAfter: number;
  loanId?: number | null;
  status?: string;
}

/** Гүйлгээний дэвтэрт мөр бичнэ. */
export async function recordTransaction(client: Client, input: RecordTransactionInput) {
  const { rows } = await client.query(
    `INSERT INTO "transaction"
        (account_id, trans_type, amount, description, balance_after, loan_id, status, reference_number)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      input.accountId,
      input.transType,
      input.amount.toFixed(2),
      input.description ?? null,
      input.balanceAfter.toFixed(2),
      input.loanId ?? null,
      input.status ?? 'Completed',
      makeReference('TX'),
    ],
  );
  return rows[0];
}

/** Хэрэглэгчид мэдэгдэл үүсгэнэ. */
export async function notify(
  client: Client,
  customerId: number,
  notificationType: string,
  message: string,
) {
  await client.query(
    `INSERT INTO notifications (customer_id, notification_type, message)
     VALUES ($1, $2, $3)`,
    [customerId, notificationType, message.slice(0, 255)],
  );
}

export const money = (value: number) => Math.round(value * 100) / 100;

/** Төлбөр хийхэд хангалттай үлдэгдэл байгаа эсэхийг шалгана. */
export function assertSufficient(account: AccountRow, amount: number, label = 'Үлдэгдэл') {
  if (money(amount) <= 0) throw badRequest('Дүн 0-ээс их байх ёстой');
  if (money(account.balance) < money(amount)) {
    throw badRequest(`${label} хүрэлцэхгүй байна`);
  }
}
