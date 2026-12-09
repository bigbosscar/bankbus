'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowDownToLine, ArrowUpFromLine, PiggyBank, Plus, Target } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, SavingsRow } from '@/lib/types';
import { formatDate, formatMoney, percent } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/table';

export default function SavingsPage() {
  const savings = useApi<SavingsRow[]>('/api/savings');
  const accounts = useApi<Account[]>('/api/accounts');

  const [activeId, setActiveId] = useState<number | null>(null);
  const [action, setAction] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState('');
  const [form, setForm] = useState({ accountId: '', goalAmount: '5000000', interestRate: '10.5' });
  const [busy, setBusy] = useState(false);

  const totalSaved = (savings.data ?? []).reduce((sum, row) => sum + Number(row.saved_amount), 0);

  async function submitAction(saving: SavingsRow) {
    if (!amount) {
      toast.error('Дүн оруулна уу');
      return;
    }
    setBusy(true);
    try {
      if (action === 'deposit') {
        await apiPost(`/api/savings/${saving.savings_id}/deposit`, {
          amount: Number(amount),
          fromAccountId: Number(form.accountId || accounts.data?.[0]?.account_id),
        });
        toast.success('Хадгаламжид нэмэгдлээ');
      } else {
        await apiPost(`/api/savings/${saving.savings_id}/withdraw`, {
          amount: Number(amount),
          toAccountId: Number(form.accountId || accounts.data?.[0]?.account_id),
        });
        toast.success('Хадгаламжаас гаргалаа');
      }
      setActiveId(null);
      setAmount('');
      savings.reload();
      accounts.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Гүйлгээ хийх боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  async function createSavings(event: React.FormEvent) {
    event.preventDefault();
    if (!form.accountId) {
      toast.error('Данс сонгоно уу');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/api/savings', {
        accountId: Number(form.accountId),
        goalAmount: Number(form.goalAmount),
        interestRate: Number(form.interestRate),
      });
      toast.success('Зорилгот хадгаламж нээгдлээ');
      savings.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Хадгаламж нээх боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Хадгаламж" description="Зорилгот хадгаламж, хүүгийн тооцоо." />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Нийт хадгалагдсан"
          value={formatMoney(totalSaved)}
          hint={`${savings.data?.length ?? 0} хадгаламж`}
          icon={<PiggyBank className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Зорилтууд"
          value={String(savings.data?.length ?? 0)}
          hint="Идэвхтэй зорилгот хадгаламж"
          icon={<Target className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Дундаж хүү"
          value={`${
            savings.data && savings.data.length
              ? (
                  savings.data.reduce((sum, row) => sum + Number(row.interest_rate ?? 0), 0) /
                  savings.data.length
                ).toFixed(1)
              : '0'
          }%`}
          hint="Жилийн"
          tone="amber"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {savings.loading && !savings.data ? (
            Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-44" />)
          ) : (savings.data ?? []).length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-400">Хадгаламж байхгүй</Card>
          ) : (
            (savings.data ?? []).map((saving) => {
              const saved = Number(saving.saved_amount);
              const goal = Number(saving.goal_amount ?? 0);
              const progress = percent(saved, goal);

              return (
                <Card key={saving.savings_id}>
                  <CardContent className="pt-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          {saving.account_number ?? '—'} · {saving.interest_rate}% жилийн хүү
                        </p>
                        <p className="mt-1 text-2xl font-semibold text-slate-900">
                          {formatMoney(saved)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Зорилт {formatMoney(goal)} · дуусах {formatDate(saving.maturity_date)}
                        </p>
                      </div>
                      <Badge tone={statusTone(saving.status)}>{saving.status}</Badge>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-[11px] text-slate-500">
                        <span>Зорилтын гүйцэтгэл</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {activeId === saving.savings_id ? (
                      <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Field label={action === 'deposit' ? 'Эх данс' : 'Авах данс'}>
                            <Select
                              value={form.accountId}
                              onChange={(event) => setForm({ ...form, accountId: event.target.value })}
                            >
                              <option value="">Сонгох</option>
                              {(accounts.data ?? []).map((account) => (
                                <option key={account.account_id} value={account.account_id}>
                                  {account.account_number} · {formatMoney(Number(account.balance), account.currency)}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Дүн">
                            <Input
                              type="number"
                              min={1}
                              value={amount}
                              onChange={(event) => setAmount(event.target.value)}
                              placeholder="500000"
                            />
                          </Field>
                        </div>
                        <div className="mt-2 flex gap-2">
                          <Button size="sm" loading={busy} onClick={() => submitAction(saving)}>
                            Баталгаажуулах
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setActiveId(null)}>
                            Болих
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setActiveId(saving.savings_id);
                            setAction('deposit');
                          }}
                        >
                          <ArrowDownToLine className="h-3.5 w-3.5" /> Нэмэх
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setActiveId(saving.savings_id);
                            setAction('withdraw');
                          }}
                        >
                          <ArrowUpFromLine className="h-3.5 w-3.5" /> Гаргах
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Шинэ хадгаламж</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={createSavings}>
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
              <Field label="Зорилтын дүн">
                <Input
                  required
                  type="number"
                  min={1000}
                  value={form.goalAmount}
                  onChange={(event) => setForm({ ...form, goalAmount: event.target.value })}
                />
              </Field>
              <Field label="Хүү (%)">
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={30}
                  value={form.interestRate}
                  onChange={(event) => setForm({ ...form, interestRate: event.target.value })}
                />
              </Field>
              <Button type="submit" className="w-full" loading={busy}>
                <Plus className="h-4 w-4" />
                Хадгаламж нээх
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
