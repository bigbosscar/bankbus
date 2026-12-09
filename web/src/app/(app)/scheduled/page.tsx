'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarClock, Check, Play, Plus, X } from 'lucide-react';
import { apiDelete, apiPatch, apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, ScheduledPayment } from '@/lib/types';
import { formatDate, formatDateTime, formatMoney, todayInput } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyRow, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

export default function ScheduledPage() {
  const list = useApi<ScheduledPayment[]>('/api/scheduled-payments');
  const accounts = useApi<Account[]>('/api/accounts');

  const [form, setForm] = useState({
    accountId: '',
    recipientName: '',
    amount: '',
    scheduledDate: todayInput(),
    frequency: 'Сар бүр',
  });
  const [busy, setBusy] = useState(false);
  const [executing, setExecuting] = useState<number | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.accountId) {
      toast.error('Данс сонгоно уу');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/api/scheduled-payments', {
        accountId: Number(form.accountId),
        recipientName: form.recipientName,
        amount: Number(form.amount),
        scheduledDate: form.scheduledDate,
        frequency: form.frequency,
      });
      toast.success('Товлосон төлбөр бүртгэгдлээ');
      setForm({ ...form, recipientName: '', amount: '' });
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Бүртгэх боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  async function execute(row: ScheduledPayment) {
    setExecuting(row.scheduled_payment_id);
    try {
      await apiPost(`/api/scheduled-payments/${row.scheduled_payment_id}/execute`);
      toast.success('Төлбөр гүйцэтгэгдлээ');
      list.reload();
      accounts.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Гүйцэтгэх боломжгүй');
    } finally {
      setExecuting(null);
    }
  }

  async function cancel(row: ScheduledPayment) {
    try {
      await apiPatch(`/api/scheduled-payments/${row.scheduled_payment_id}`, { status: 'Cancelled' });
      toast.success('Цуцлагдлаа');
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Цуцлах боломжгүй');
    }
  }

  async function remove(row: ScheduledPayment) {
    if (!window.confirm('Устгах уу?')) return;
    try {
      await apiDelete(`/api/scheduled-payments/${row.scheduled_payment_id}`);
      toast.success('Устгагдлаа');
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Устгах боломжгүй');
    }
  }

  return (
    <>
      <PageHeader title="Товлосон төлбөр" description="Давтамжтай төлбөрүүд, гараар гүйцэтгэх." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-indigo-500" />
              Шинэ товлосон төлбөр
            </CardTitle>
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
                      {account.account_number} · {formatMoney(Number(account.balance), account.currency)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Хүлээн авагч">
                <Input
                  required
                  value={form.recipientName}
                  onChange={(event) => setForm({ ...form, recipientName: event.target.value })}
                  placeholder="Орон сууцны түрээс"
                />
              </Field>
              <Field label="Дүн">
                <Input
                  required
                  type="number"
                  min={1}
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="900000"
                />
              </Field>
              <Field label="Огноо">
                <Input
                  required
                  type="date"
                  value={form.scheduledDate}
                  onChange={(event) => setForm({ ...form, scheduledDate: event.target.value })}
                />
              </Field>
              <Field label="Давтамж">
                <Select
                  value={form.frequency}
                  onChange={(event) => setForm({ ...form, frequency: event.target.value })}
                >
                  {['Сар бүр', 'Долоо хоног бүр', 'Жил бүр', 'Нэг удаа'].map((frequency) => (
                    <option key={frequency} value={frequency}>
                      {frequency}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit" className="w-full" loading={busy}>
                <Plus className="h-4 w-4" />
                Бүртгэх
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="table-shell lg:col-span-2">
          <Table>
            <THead>
              <TR>
                <TH>Хүлээн авагч</TH>
                <TH>Огноо</TH>
                <TH>Давтамж</TH>
                <TH className="text-right">Дүн</TH>
                <TH>Төлөв</TH>
                <TH className="text-right">Үйлдэл</TH>
              </TR>
            </THead>
            <TBody>
              {(list.data ?? []).length === 0 ? (
                <EmptyRow colSpan={6} message="Товлосон төлбөр байхгүй" />
              ) : (
                (list.data ?? []).map((row) => (
                  <TR key={row.scheduled_payment_id}>
                    <TD>
                      <p className="text-sm font-medium text-slate-800">{row.recipient_name}</p>
                      <p className="font-mono text-[10px] text-slate-400">{row.account_number}</p>
                    </TD>
                    <TD className="whitespace-nowrap text-xs text-slate-500">
                      {formatDateTime(row.scheduled_date)}
                    </TD>
                    <TD className="text-xs text-slate-500">{row.frequency}</TD>
                    <TD className="text-right font-semibold whitespace-nowrap text-slate-900">
                      {formatMoney(Number(row.amount))}
                    </TD>
                    <TD>
                      <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                    </TD>
                    <TD>
                      <div className="flex justify-end gap-1">
                        {row.status === 'Scheduled' ? (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Гүйцэтгэх"
                              loading={executing === row.scheduled_payment_id}
                              onClick={() => execute(row)}
                            >
                              <Play className="h-3.5 w-3.5 text-emerald-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Цуцлах"
                              onClick={() => cancel(row)}
                            >
                              <X className="h-3.5 w-3.5 text-amber-600" />
                            </Button>
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            <Check className="inline h-3 w-3" /> Дууссан
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Устгах"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => remove(row)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-400">
        Ойрын төлбөр: {formatDate((list.data ?? []).find((row) => row.status === 'Scheduled')?.scheduled_date ?? null)}
      </p>
    </>
  );
}
