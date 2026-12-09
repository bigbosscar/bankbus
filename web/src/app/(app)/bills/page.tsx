'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Receipt } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, BillPayment } from '@/lib/types';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyRow, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

const providers: Record<string, string[]> = {
  Цахилгаан: ['ДЦС-4', 'ДЦС-3'],
  Ус: ['УБ Ус', 'Орон сууцны засаг'],
  Дулаан: ['УБ Дулаан'],
  Интернет: ['Юнител', 'Мобиком', 'Скаймедиа'],
  'Гар утас': ['Мобиком', 'Юнител', 'Скайтел'],
  Телевиз: ['Скаймедиа'],
  Даатгал: ['Монгол Даатгал'],
};

export default function BillsPage() {
  const bills = useApi<BillPayment[]>('/api/bills');
  const accounts = useApi<Account[]>('/api/accounts');

  const [form, setForm] = useState({
    accountId: '',
    billType: 'Цахилгаан',
    providerName: 'ДЦС-4',
    amount: '',
  });
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.accountId) {
      toast.error('Данс сонгоно уу');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/api/bills', {
        accountId: Number(form.accountId),
        billType: form.billType,
        providerName: form.providerName,
        amount: Number(form.amount),
      });
      toast.success('Төлбөр амжилттай төлөгдлөө');
      setForm({ ...form, amount: '' });
      bills.reload();
      accounts.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Төлбөр төлөх боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  const total = (bills.data ?? []).reduce((sum, row) => sum + Number(row.amount), 0);

  return (
    <>
      <PageHeader title="Төлбөр" description="Нийтийн үйлчилгээ, даатгал, интернетийн төлбөр." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-indigo-500" />
              Төлбөр төлөх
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
              <Field label="Төлбөрийн төрөл">
                <Select
                  value={form.billType}
                  onChange={(event) => {
                    const type = event.target.value;
                    setForm({ ...form, billType: type, providerName: providers[type]?.[0] ?? '' });
                  }}
                >
                  {Object.keys(providers).map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Үйлчилгээ үзүүлэгч">
                <Select
                  value={form.providerName}
                  onChange={(event) => setForm({ ...form, providerName: event.target.value })}
                >
                  {(providers[form.billType] ?? []).map((provider) => (
                    <option key={provider} value={provider}>
                      {provider}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Дүн">
                <Input
                  required
                  type="number"
                  min={1}
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="95000"
                />
              </Field>
              <Button type="submit" className="w-full" loading={busy}>
                Төлөх
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-xs text-slate-500">Нийт төлсөн</p>
            <p className="text-sm font-semibold text-slate-900">{formatMoney(total)}</p>
          </div>

          <div className="table-shell">
            <Table>
              <THead>
                <TR>
                  <TH>Огноо</TH>
                  <TH>Төрөл</TH>
                  <TH>Үйлчилгээ</TH>
                  <TH>Данс</TH>
                  <TH className="text-right">Дүн</TH>
                  <TH>Төлөв</TH>
                </TR>
              </THead>
              <TBody>
                {(bills.data ?? []).length === 0 ? (
                  <EmptyRow colSpan={6} message="Төлбөрийн түүх байхгүй" />
                ) : (
                  (bills.data ?? []).map((row) => (
                    <TR key={row.payment_id}>
                      <TD className="whitespace-nowrap text-xs text-slate-500">
                        {formatDateTime(row.payment_date)}
                      </TD>
                      <TD className="text-sm font-medium text-slate-800">{row.bill_type}</TD>
                      <TD className="text-xs text-slate-500">{row.provider_name ?? '—'}</TD>
                      <TD className="font-mono text-xs text-slate-500">{row.account_number}</TD>
                      <TD className="text-right font-semibold whitespace-nowrap text-slate-900">
                        {formatMoney(Number(row.amount))}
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
      </div>
    </>
  );
}
