'use client';

import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Search } from 'lucide-react';
import { useApi } from '@/lib/use-api';
import type { Account, TransactionRow } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyRow, Skeleton, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface Summary {
  inflow: number;
  outflow: number;
  count: number;
}

const PAGE_SIZE = 15;

export default function TransactionsPage() {
  const [accountId, setAccountId] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const [applied, setApplied] = useState({ q: '', from: '', to: '' });

  const accounts = useApi<Account[]>('/api/accounts');
  const summary = useApi<Summary>('/api/transactions/summary');

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (accountId) params.set('accountId', accountId);
    if (type) params.set('type', type);
    if (applied.q) params.set('q', applied.q);
    if (applied.from) params.set('from', applied.from);
    if (applied.to) params.set('to', applied.to);
    params.set('limit', String(PAGE_SIZE));
    params.set('offset', String(page * PAGE_SIZE));
    return params.toString();
  }, [accountId, type, applied, page]);

  const transactions = useApi<Page<TransactionRow>>(`/api/transactions?${query}`);

  function applyFilters(event?: React.FormEvent) {
    event?.preventDefault();
    setPage(0);
    setApplied({ q, from, to });
  }

  const total = transactions.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Гүйлгээний дэвтэр"
        description="Бүх орлого, зарлагыг шүүж харна уу."
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Энэ сарын орлого"
          value={formatMoney(summary.data?.inflow ?? 0)}
          icon={<ArrowDownLeft className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Энэ сарын зарлага"
          value={formatMoney(summary.data?.outflow ?? 0)}
          icon={<ArrowUpRight className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label="Гүйлгээний тоо"
          value={String(summary.data?.count ?? 0)}
          hint="Энэ сар"
          tone="indigo"
        />
      </div>

      <Card className="mb-4 p-4">
        <form className="grid gap-3 md:grid-cols-2 xl:grid-cols-6" onSubmit={applyFilters}>
          <Field label="Данс" className="xl:col-span-1">
            <Select value={accountId} onChange={(event) => { setAccountId(event.target.value); setPage(0); }}>
              <option value="">Бүх данс</option>
              {(accounts.data ?? []).map((account) => (
                <option key={account.account_id} value={account.account_id}>
                  {account.account_number} · {account.account_type}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Төрөл">
            <Select value={type} onChange={(event) => { setType(event.target.value); setPage(0); }}>
              <option value="">Бүх төрөл</option>
              {['Deposit', 'Payment', 'Transfer', 'Withdrawal', 'Interest'].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Хайлт">
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Тайлбар, дугаар"
            />
          </Field>
          <Field label="Эхлэх">
            <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field label="Дуусах">
            <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </Field>
          <div className="flex items-end">
            <Button type="submit" className="w-full">
              <Search className="h-4 w-4" />
              Шүүх
            </Button>
          </div>
        </form>
      </Card>

      <div className="table-shell">
        <Table>
          <THead>
            <TR>
              <TH>Огноо</TH>
              <TH>Данс</TH>
              <TH>Тайлбар</TH>
              <TH>Төрөл</TH>
              <TH className="text-right">Дүн</TH>
              <TH className="text-right">Үлдэгдэл</TH>
              <TH>Төлөв</TH>
            </TR>
          </THead>
          <TBody>
            {transactions.loading && !transactions.data ? (
              Array.from({ length: 6 }).map((_, index) => (
                <TR key={index}>
                  <TD colSpan={7}>
                    <Skeleton className="h-6" />
                  </TD>
                </TR>
              ))
            ) : transactions.data && transactions.data.items.length > 0 ? (
              transactions.data.items.map((row) => {
                const incoming = row.trans_type === 'Deposit' || row.trans_type === 'Interest';
                return (
                  <TR key={row.transaction_id}>
                    <TD className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(row.trans_date)}
                    </TD>
                    <TD className="font-mono text-xs text-slate-500">{row.account_number}</TD>
                    <TD className="max-w-64">
                      <p className="truncate text-sm text-slate-800">{row.description ?? '—'}</p>
                      <p className="font-mono text-[10px] text-slate-400">{row.reference_number}</p>
                    </TD>
                    <TD>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                          incoming ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600',
                        )}
                      >
                        {incoming ? (
                          <ArrowDownLeft className="h-3 w-3" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {row.trans_type}
                      </span>
                    </TD>
                    <TD
                      className={cn(
                        'text-right font-semibold whitespace-nowrap',
                        incoming ? 'text-emerald-600' : 'text-slate-900',
                      )}
                    >
                      {incoming ? '+' : '−'}
                      {formatMoney(Number(row.amount))}
                    </TD>
                    <TD className="text-right whitespace-nowrap text-slate-500">
                      {formatMoney(Number(row.balance_after))}
                    </TD>
                    <TD>
                      <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                    </TD>
                  </TR>
                );
              })
            ) : (
              <EmptyRow colSpan={7} message="Шүүлтэд тохирох гүйлгээ олдсонгүй" />
            )}
          </TBody>
        </Table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <p>
          Нийт <span className="font-semibold text-slate-700">{total}</span> гүйлгээ · {page + 1}/
          {pageCount} хуудас
        </p>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((value) => Math.max(0, value - 1))}
          >
            Өмнөх
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={page + 1 >= pageCount}
            onClick={() => setPage((value) => value + 1)}
          >
            Дараах
          </Button>
        </div>
      </div>
    </>
  );
}
