import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './env';
import { pool } from './db';
import { ApiError } from './lib/http';
import { accountsRouter } from './routes/accounts';
import { authRouter } from './routes/auth';
import { beneficiariesRouter } from './routes/beneficiaries';
import { billsRouter } from './routes/bills';
import { cardsRouter } from './routes/cards';
import { dashboardRouter } from './routes/dashboard';
import { incomeRouter } from './routes/income';
import { loansRouter } from './routes/loans';
import { metaRouter } from './routes/meta';
import { notificationsRouter } from './routes/notifications';
import { savingsRouter } from './routes/savings';
import { scheduledRouter } from './routes/scheduled';
import { supportRouter } from './routes/support';
import { transactionsRouter } from './routes/transactions';
import { transfersRouter } from './routes/transfers';

export const app = express();

app.use(
  cors({
    origin: env.corsOrigin.split(',').map((origin) => origin.trim()),
    credentials: false,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', async (_req, res) => {
  const { rows } = await pool.query('SELECT NOW() AS now');
  res.json({ status: 'ok', database: 'connected', now: rows[0].now });
});

app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/accounts', accountsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/transfers', transfersRouter);
app.use('/api/cards', cardsRouter);
app.use('/api/loans', loansRouter);
app.use('/api/savings', savingsRouter);
app.use('/api/beneficiaries', beneficiariesRouter);
app.use('/api/bills', billsRouter);
app.use('/api/incomes', incomeRouter);
app.use('/api/scheduled-payments', scheduledRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/support-tickets', supportRouter);
app.use('/api/meta', metaRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint олдсонгүй' });
});

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ error: error.message, details: error.details });
    return;
  }

  const pgError = error as { code?: string; constraint?: string; detail?: string };
  if (pgError.code === '23505') {
    res.status(409).json({ error: 'Давхцсан утга байна', details: pgError.detail });
    return;
  }
  if (pgError.code === '23503') {
    res.status(409).json({ error: 'Холбогдох мэдээлэл олдсонгүй', details: pgError.detail });
    return;
  }
  if (pgError.code === '23514' || pgError.code === '23502') {
    res.status(400).json({ error: 'Мэдээлэл буруу байна', details: pgError.detail });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Серверийн алдаа гарлаа' });
};

app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`Bank Bus API listening on http://localhost:${env.port}`);
  });
}
