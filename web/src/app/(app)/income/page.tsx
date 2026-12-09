'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { TrendingUp } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, IncomeRow } from '@/lib/types';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyRow, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

export default function IncomePage() {
  const incomes = useApi<IncomeRow[]>('/api/incomes');
  const accounts = useApi<Account[]>('/api/accounts');

  const [form, setForm] = useState({
    accountId: '',
    incomeType: 'Цалин',
    sourceName: '',
    amount: '',
    description: '',
  });
  const [busy, setBusy] = useState(false);

  const total = (incomes.data ?? []).reduce((sum, row) => sum + Number(row.amount), 0);
  const thisMonth = (incomes.data ?? [])
    .filter((row) => new Date(row.income_date).getMonth() === new Date().getMonth())
    .reduce((sum, row) => sum + Number(row.amount), 0);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.accountId) {
      toast.error('Данс сонгоно уу');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/api/incomes', {
        accountId: Number(form.accountId),
        incomeType: form.incomeType,
        sourceName: form.sourceName || undefined,
        amount: Number(form.amount),
        description: form.description || undefined,
      });
      toast.success('Орлого бүртгэгдлээ');
      setForm({ ...form, amount: '', sourceName: '', description: '' });
      incomes.reload();
      accounts.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Бүртгэх боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Орлого" description="Цалин, нэмэлт орлогыг бүртгэж, дансанд тусгана." />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Нийт орлого"
          value={formatMoney(total)}
          hint={`${incomes.data?.length ?? 0} бүртгэл`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard label="Энэ сар" value={formatMoney(thisMonth)} tone="indigo" />
        <StatCard
          label="Дундаж орлого"
          value={formatMoney(
            incomes.data && incomes.data.length ? total / incomes.data.length : 0,
          )}
          tone="slate"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Орлого бүртгэх</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={submit}>
              <Field label="Данс">
                <Select
                  required
                  value={form.accountId}
                  onChange={(event) => setForm({ ...form, accountId: event.target.value })}
                >
                  <option value="">Данс сонгох</option>
                  {(accounts.data ?? []).map((account) => (
                    <option key={account.account_id} value={account.account_id}>
                      {account.account_number} · {account.account_type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Орлогын төрөл">
                <Select
                  value={form.incomeType}
                  onChange={(event) => setForm({ ...form, incomeType: event.target.value })}
                >
                  {['Цалин', 'Хүү', 'Нэмэлт', 'Дивиденд', 'Тэтгэвэр'].map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Эх үүсвэр" hint="Заавал биш">
                <Input
                  value={form.sourceName}
                  onChange={(event) => setForm({ ...form, sourceName: event.target.value })}
                  placeholder="Монгол Банк ХХК"
                />
              </Field>
              <Field label="Дүн">
                <Input
                  required
                  type="number"
                  min={1}
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="2800000"
                />
              </Field>
              <Field label="Тайлбар" hint="Заавал биш">
                <Input
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="12-р сарын цалин"
                />
              </Field>
              <Button type="submit" className="w-full" loading={busy}>
                Бүртгэх
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="table-shell lg:col-span-2">
          <Table>
            <THead>
              <TR>
                <TH>Огноо</TH>
                <TH>Төрөл</TH>
                <TH>Эх үүсвэр</TH>
                <TH>Тайлбар</TH>
                <TH className="text-right">Дүн</TH>
                <TH>Төлөв</TH>
              </TR>
            </THead>
            <TBody>
              {(incomes.data ?? []).length === 0 ? (
                <EmptyRow colSpan={6} message="Орлогын бүртгэл байхгүй" />
              ) : (
                (incomes.data ?? []).map((row) => (
                  <TR key={row.income_id}>
                    <TD className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(row.income_date)}
                    </TD>
                    <TD className="text-sm font-medium text-slate-800">{row.income_type}</TD>
                    <TD className="text-xs text-slate-500">{row.source_name ?? '—'}</TD>
                    <TD className="max-w-52 truncate text-xs text-slate-500">
                      {row.description ?? '—'}
                    </TD>
                    <TD className="text-right font-semibold whitespace-nowrap text-emerald-600">
                      +{formatMoney(Number(row.amount))}
                    </TD>
                    <TD>
                      <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </div>
      </div>
    </>
  );
}
