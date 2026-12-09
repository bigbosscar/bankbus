'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Banknote, Landmark, Percent, Plus } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, LoanRow } from '@/lib/types';
import { formatDate, formatMoney, percent } from '@/lib/format';
import { PageHeader, StatCard } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/table';

export default function LoansPage() {
  const loans = useApi<LoanRow[]>('/api/loans');
  const accounts = useApi<Account[]>('/api/accounts');

  const [request, setRequest] = useState({ principal: '10000000', interestRate: '16.5', termMonths: '24' });
  const [creating, setCreating] = useState(false);

  const [payingId, setPayingId] = useState<number | null>(null);
  const [payment, setPayment] = useState({ accountId: '', amount: '' });
  const [submitting, setSubmitting] = useState(false);

  const totalRemaining = (loans.data ?? []).reduce(
    (sum, loan) => sum + Number(loan.remaining_balance),
    0,
  );

  async function createLoan(event: React.FormEvent) {
    event.preventDefault();
    setCreating(true);
    try {
      await apiPost('/api/loans', {
        principal: Number(request.principal),
        interestRate: Number(request.interestRate),
        termMonths: Number(request.termMonths),
      });
      toast.success('Зээлийн хүсэлт зөвшөөрөгдлөө');
      loans.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Хүсэлт илгээх боломжгүй');
    } finally {
      setCreating(false);
    }
  }

  async function pay(loan: LoanRow) {
    if (!payment.accountId || !payment.amount) {
      toast.error('Данс болон дүнгээ бөглөнө үү');
      return;
    }
    setSubmitting(true);
    try {
      const result = await apiPost<{ remaining_balance: number }>(
        `/api/loans/${loan.loan_id}/payments`,
        { accountId: Number(payment.accountId), amount: Number(payment.amount) },
      );
      toast.success(`Төлбөр амжилттай. Үлдэгдэл: ${formatMoney(result.remaining_balance)}`);
      setPayingId(null);
      setPayment({ accountId: '', amount: '' });
      loans.reload();
      accounts.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Төлбөр хийх боломжгүй');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader title="Зээл" description="Зээлийн явц, төлбөр, шинэ хүсэлт." />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Нийт үлдэгдэл"
          value={formatMoney(totalRemaining)}
          hint={`${loans.data?.length ?? 0} зээл`}
          icon={<Landmark className="h-5 w-5" />}
        />
        <StatCard
          label="Нийт төлсөн хүү"
          value={formatMoney((loans.data ?? []).reduce((sum, loan) => sum + Number(loan.interest_paid), 0))}
          icon={<Percent className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Төлсөн үндсэн"
          value={formatMoney((loans.data ?? []).reduce((sum, loan) => sum + Number(loan.principal_paid), 0))}
          icon={<Banknote className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {loans.loading && !loans.data ? (
            Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-48" />)
          ) : (loans.data ?? []).length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-400">Зээл байхгүй</Card>
          ) : (
            (loans.data ?? []).map((loan) => {
              const paid = Number(loan.principal) - Number(loan.remaining_balance);
              const progress = percent(paid, Number(loan.principal));
              const monthlyInterest = (Number(loan.remaining_balance) * Number(loan.interest_rate)) / 100 / 12;

              return (
                <Card key={loan.loan_id}>
                  <CardContent className="pt-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">Зээл #{loan.loan_id}</p>
                        <p className="mt-1 text-2xl font-semibold text-slate-900">
                          {formatMoney(Number(loan.remaining_balance))}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Үндсэн {formatMoney(Number(loan.principal))} · {loan.term_months} сар ·{' '}
                          {formatDate(loan.start_date)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <Badge tone={statusTone(loan.status)}>{loan.status}</Badge>
                        <span className="text-xs font-medium text-slate-500">
                          {loan.interest_rate}% жилийн хүү
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex justify-between text-[11px] text-slate-500">
                        <span>Төлсөн: {formatMoney(paid)}</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] text-slate-500 sm:grid-cols-3">
                      <div>
                        <p className="text-slate-400">Энэ сарын хүү</p>
                        <p className="font-medium text-slate-700">{formatMoney(monthlyInterest)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Төлбөрийн тоо</p>
                        <p className="font-medium text-slate-700">{loan.payment_count}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Сүүлийн төлбөр</p>
                        <p className="font-medium text-slate-700">{formatDate(loan.last_payment_date)}</p>
                      </div>
                    </div>

                    {payingId === loan.loan_id ? (
                      <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Field label="Данс">
                            <Select
                              value={payment.accountId}
                              onChange={(event) => setPayment({ ...payment, accountId: event.target.value })}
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
                              value={payment.amount}
                              onChange={(event) => setPayment({ ...payment, amount: event.target.value })}
                              placeholder="712500"
                            />
                          </Field>
                        </div>
                        <div className="mt-2 flex gap-2">
                          <Button size="sm" loading={submitting} onClick={() => pay(loan)}>
                            Төлөх
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setPayingId(null)}>
                            Болих
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mt-4"
                        onClick={() => {
                          setPayingId(loan.loan_id);
                          setPayment({ accountId: '', amount: String(Math.round(monthlyInterest * 2)) });
                        }}
                      >
                        Төлбөр хийх
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Зээлийн хүсэлт</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={createLoan}>
              <Field label="Үндсэн дүн">
                <Input
                  required
                  type="number"
                  min={100000}
                  value={request.principal}
                  onChange={(event) => setRequest({ ...request, principal: event.target.value })}
                />
              </Field>
              <Field label="Жилийн хүү (%)">
                <Input
                  required
                  type="number"
                  step="0.1"
                  min={0}
                  max={60}
                  value={request.interestRate}
                  onChange={(event) => setRequest({ ...request, interestRate: event.target.value })}
                />
              </Field>
              <Field label="Хугацаа (сар)">
                <Select
                  value={request.termMonths}
                  onChange={(event) => setRequest({ ...request, termMonths: event.target.value })}
                >
                  {[12, 24, 36, 48, 60].map((month) => (
                    <option key={month} value={month}>
                      {month} сар
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Сарын хүү (эхний)</span>
                  <span className="font-medium text-slate-700">
                    {formatMoney(
                      (Number(request.principal) * Number(request.interestRate)) / 100 / 12,
                    )}
                  </span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span>Нийт төлөх (хүүгүй)</span>
                  <span className="font-medium text-slate-700">
                    {formatMoney(Number(request.principal))}
                  </span>
                </div>
              </div>
              <Button type="submit" className="w-full" loading={creating}>
                <Plus className="h-4 w-4" />
                Хүсэлт илгээх
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
