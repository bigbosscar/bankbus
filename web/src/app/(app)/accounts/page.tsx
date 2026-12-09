'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CreditCard, Plus, Snowflake, Wallet } from 'lucide-react';
import { apiPatch, apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatDate, formatMoney } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/table';

interface Summary {
  byCurrency: { currency: string; balance: number; accounts: number }[];
  monthInflow: number;
  monthOutflow: number;
}

export default function AccountsPage() {
  const { data, loading, reload } = useApi<Account[]>('/api/accounts');
  const summary = useApi<Summary>('/api/accounts/summary');
  const [form, setForm] = useState({ accountType: 'Харилцах', currency: 'MNT' });
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function createAccount(event: React.FormEvent) {
    event.preventDefault();
    setCreating(true);
    try {
      await apiPost('/api/accounts', form);
      toast.success('Шинэ данс нээгдлээ');
      setForm({ accountType: 'Харилцах', currency: 'MNT' });
      reload();
      summary.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Данс нээх боломжгүй');
    } finally {
      setCreating(false);
    }
  }

  async function setStatus(account: Account, status: string) {
    setBusyId(account.account_id);
    try {
      await apiPatch(`/api/accounts/${account.account_id}`, { status });
      toast.success(status === 'Frozen' ? 'Данс царцлаа' : 'Данс идэвхжлээ');
      reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Төлөв өөрчлөх боломжгүй');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Миний данс"
        description="Харилцах, хадгаламж, зээлийн данснууд нэг дор."
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        {(summary.data?.byCurrency ?? []).map((row) => (
          <Card key={row.currency} className="p-5">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              {row.currency} нийт
            </p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {formatMoney(Number(row.balance), row.currency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">{row.accounts} данс</p>
          </Card>
        ))}
        {summary.data ? (
          <Card className="p-5">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Энэ сарын урсгал
            </p>
            <p className="mt-2 text-lg font-semibold text-emerald-600">
              +{formatMoney(Number(summary.data.monthInflow))}
            </p>
            <p className="text-lg font-semibold text-rose-500">
              −{formatMoney(Number(summary.data.monthOutflow))}
            </p>
          </Card>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {loading && !data
            ? Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-40" />)
            : (data ?? []).map((account) => (
                <Card key={account.account_id} className="overflow-hidden">
                  <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Wallet className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{account.account_type}</p>
                        <p className="font-mono text-xs tracking-wider text-slate-400">
                          {account.account_number}
                        </p>
                      </div>
                    </div>
                    <Badge tone={statusTone(account.status)}>{account.status}</Badge>
                  </div>

                  <CardContent className="pt-4">
                    <p className="text-3xl font-semibold tracking-tight text-slate-900">
                      {formatMoney(Number(account.balance), account.currency)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span>Нээгдсэн: {formatDate(account.open_date)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <CreditCard className="h-3 w-3" /> {account.card_count ?? 0} карт
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={busyId === account.account_id}
                        onClick={() =>
                          setStatus(account, account.status === 'Active' ? 'Frozen' : 'Active')
                        }
                      >
                        <Snowflake className="h-3.5 w-3.5" />
                        {account.status === 'Active' ? 'Царцлах' : 'Идэвхжүүлэх'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Шинэ данс нээх</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={createAccount}>
              <Field label="Дансны төрөл">
                <Select
                  value={form.accountType}
                  onChange={(event) => setForm({ ...form, accountType: event.target.value })}
                >
                  <option value="Харилцах">Харилцах</option>
                  <option value="Хадгаламж">Хадгаламж</option>
                  <option value="Зээлийн">Зээлийн</option>
                </Select>
              </Field>
              <Field label="Валют">
                <Select
                  value={form.currency}
                  onChange={(event) => setForm({ ...form, currency: event.target.value })}
                >
                  <option value="MNT">MNT — Төгрөг</option>
                  <option value="USD">USD — Доллар</option>
                  <option value="EUR">EUR — Евро</option>
                </Select>
              </Field>
              <Field label="Дансны дугаар" hint="Автоматаар 50-аар эхэлсэн 10 оронтой дугаар үүснэ.">
                <Input value="Автомат" disabled />
              </Field>
              <Button type="submit" className="w-full" loading={creating}>
                <Plus className="h-4 w-4" />
                Данс нээх
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
