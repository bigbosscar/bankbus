'use client';

import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BellRing,
  CalendarClock,
  ChevronRight,
  CreditCard,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApi } from '@/lib/use-api';
import type { DashboardData } from '@/lib/types';
import { formatDate, formatDateTime, formatMoney, monthLabel, percent } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/table';
import { Button } from '@/components/ui/button';

const expenseColors = [
  'bg-indigo-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-sky-500',
  'bg-violet-500',
  'bg-teal-500',
];

export default function DashboardPage() {
  const { data, loading, error } = useApi<DashboardData>('/api/dashboard');

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-medium text-rose-600">{error}</p>
        <p className="mt-1 text-xs text-slate-500">API сервер ажиллаж байгаа эсэхийг шалгана уу.</p>
      </Card>
    );
  }

  if (!data) return null;

  const mnt = data.totals.MNT ?? 0;
  const usd = data.totals.USD ?? 0;
  const current = data.monthly[data.monthly.length - 1] ?? { inflow: 0, outflow: 0 };
  const maxFlow = Math.max(1, ...data.monthly.flatMap((row) => [row.inflow, row.outflow]));
  const expenseTotal = data.expenses.reduce((sum, row) => sum + Number(row.amount), 0);

  return (
    <>
      <PageHeader
        title={`Сайн байна уу, ${data.customer.name.split(' ')[0]} 👋`}
        description="Таны санхүүгийн тойм — өнөөдрийн байдлаар."
        actions={
          <>
            <span className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600">
              <PiggyBank className="h-4 w-4 text-indigo-500" />
              {data.accounts.length} идэвхтэй данс
            </span>
            <Link href="/transfers">
              <Button size="sm">
                <ArrowUpRight className="h-4 w-4" />
                Шилжүүлэг хийх
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Нийт үлдэгдэл (MNT)"
          value={formatMoney(mnt)}
          hint={`${data.accounts.filter((account) => account.currency === 'MNT').length} данс`}
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label="Валютын үлдэгдэл"
          value={formatMoney(usd, 'USD')}
          hint="USD харилцах"
          icon={<CreditCard className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          label="Энэ сарын орлого"
          value={formatMoney(current.inflow)}
          hint={`${monthLabel(data.monthly[data.monthly.length - 1]?.month ?? '')}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Энэ сарын зарлага"
          value={formatMoney(current.outflow)}
          hint={`${data.recentTransactions.length} сүүлийн гүйлгээ`}
          icon={<TrendingDown className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>6 сарын мөнгөн урсгал</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">Орлого ба зарлагын харьцуулалт</p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Орлого
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" /> Зарлага
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex h-56 items-end gap-3 sm:gap-5">
              {data.monthly.map((row) => (
                <div key={row.month} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-44 w-full items-end justify-center gap-1">
                    <div
                      className="group relative w-1/3 rounded-t-md bg-indigo-500/90 transition hover:bg-indigo-600"
                      style={{ height: `${Math.max(4, (row.inflow / maxFlow) * 100)}%` }}
                      title={`Орлого: ${formatMoney(row.inflow)}`}
                    />
                    <div
                      className="group relative w-1/3 rounded-t-md bg-rose-400/90 transition hover:bg-rose-500"
                      style={{ height: `${Math.max(4, (row.outflow / maxFlow) * 100)}%` }}
                      title={`Зарлага: ${formatMoney(row.outflow)}`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{monthLabel(row.month)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Зарлагын ангилал</CardTitle>
            <Badge tone="neutral">90 хоног</Badge>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {data.expenses.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">Зарлага бүртгэгдээгүй</p>
            ) : (
              data.expenses.slice(0, 6).map((row, index) => (
                <div key={row.category}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.category}</span>
                    <span className="text-slate-500">{formatMoney(Number(row.amount))}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${expenseColors[index % expenseColors.length]}`}
                      style={{ width: `${percent(Number(row.amount), expenseTotal)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Сүүлийн гүйлгээ</CardTitle>
            <Link
              href="/transactions"
              className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Бүгдийг харах <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <div className="divide-y divide-slate-100">
            {data.recentTransactions.map((row) => {
              const incoming = row.trans_type === 'Deposit' || row.trans_type === 'Interest';
              return (
                <div key={row.transaction_id} className="flex items-center gap-3 px-5 py-3">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                      incoming ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'
                    }`}
                  >
                    {incoming ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {row.description ?? row.trans_type}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {row.account_number} · {formatDateTime(row.trans_date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-semibold ${
                        incoming ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {incoming ? '+' : '−'}
                      {formatMoney(Number(row.amount))}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {formatMoney(Number(row.balance_after))}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Товлосон төлбөр</CardTitle>
              <Link
                href="/scheduled"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Удирдах
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.scheduled.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">Товлосон төлбөр байхгүй</p>
              ) : (
                data.scheduled.map((row) => (
                  <div key={row.scheduled_payment_id} className="flex items-center gap-3">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-600">
                      <CalendarClock className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-800">
                        {row.recipient_name}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatDate(row.scheduled_date)}</p>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {formatMoney(Number(row.amount))}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Link href="/notifications" className="block">
            <Card className="flex items-center gap-3 p-5 transition hover:border-indigo-200 hover:bg-indigo-50/40">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <BellRing className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {data.unreadNotifications} уншаагүй мэдэгдэл
                </p>
                <p className="text-xs text-slate-500">Хамгийн сүүлийн үйл үйл явдлууд</p>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Card>
          </Link>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.accounts.map((account) => (
          <Card key={account.account_id} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{account.account_type}</p>
                <p className="mt-1 font-mono text-xs tracking-wider text-slate-400">
                  {account.account_number}
                </p>
              </div>
              <Badge tone={statusTone(account.status)}>{account.status}</Badge>
            </div>
            <p className="mt-4 text-xl font-semibold text-slate-900">
              {formatMoney(Number(account.balance), account.currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {account.card_count ?? 0} карт · {formatDate(account.open_date)}-нд нээгдсэн
            </p>
          </Card>
        ))}
      </div>
    </>
  );
}
