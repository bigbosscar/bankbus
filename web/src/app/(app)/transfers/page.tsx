'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, Send } from 'lucide-react';
import { apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, Beneficiary, TransferRow } from '@/lib/types';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyRow, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

export default function TransfersPage() {
  const accounts = useApi<Account[]>('/api/accounts');
  const beneficiaries = useApi<Beneficiary[]>('/api/beneficiaries');
  const history = useApi<TransferRow[]>('/api/transfers');

  const [form, setForm] = useState({ fromAccountId: '', toAccountNumber: '', amount: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  const selected = (accounts.data ?? []).find(
    (account) => String(account.account_id) === form.fromAccountId,
  );

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.fromAccountId) {
      toast.error('Эх данс сонгоно уу');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiPost<TransferRow>('/api/transfers', {
        fromAccountId: Number(form.fromAccountId),
        toAccountNumber: form.toAccountNumber.trim(),
        amount: Number(form.amount),
        description: form.description || undefined,
      });
      toast.success(`Шилжүүлэг амжилттай · ${result.reference_number}`);
      setForm({ fromAccountId: form.fromAccountId, toAccountNumber: '', amount: '', description: '' });
      accounts.reload();
      history.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Шилжүүлэг хийх боломжгүй');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader title="Шилжүүлэг" description="Данс хооронд болон хүлээн авагч руу мөнгө шилжүүлэх." />

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Шинэ шилжүүлэг</CardTitle>
            <Badge tone="info">Атомит</Badge>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSubmit}>
              <Field label="Эх данс">
                <Select
                  required
                  value={form.fromAccountId}
                  onChange={(event) => setForm({ ...form, fromAccountId: event.target.value })}
                >
                  <option value="">Данс сонгох</option>
                  {(accounts.data ?? [])
                    .filter((account) => account.status === 'Active')
                    .map((account) => (
                      <option key={account.account_id} value={account.account_id}>
                        {account.account_number} · {formatMoney(Number(account.balance), account.currency)}
                      </option>
                    ))}
                </Select>
              </Field>

              <Field label="Хүлээн авагч" hint="Банк Бус-ын дансны дугаар эсвэл хүлээн авагчаас сонгоно уу.">
                <Select
                  value=""
                  onChange={(event) => {
                    if (event.target.value) {
                      setForm({ ...form, toAccountNumber: event.target.value });
                    }
                  }}
                >
                  <option value="">Хүлээн авагчаас сонгох</option>
                  {(beneficiaries.data ?? []).map((person) => (
                    <option key={person.beneficiary_id} value={person.account_number}>
                      {person.beneficiary_name} · {person.bank_name} · {person.account_number}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Дансны дугаар">
                <Input
                  required
                  inputMode="numeric"
                  value={form.toAccountNumber}
                  onChange={(event) => setForm({ ...form, toAccountNumber: event.target.value })}
                  placeholder="5020000001"
                />
              </Field>

              <Field label="Дүн" hint={selected ? `Боломжит: ${formatMoney(Number(selected.balance), selected.currency)}` : undefined}>
                <Input
                  required
                  type="number"
                  min={1}
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="100000"
                />
              </Field>

              <Field label="Тайлбар" hint="Заавал биш">
                <Input
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Гүйлгээний утга"
                />
              </Field>

              <Button type="submit" className="w-full" size="lg" loading={submitting}>
                <Send className="h-4 w-4" />
                Шилжүүлэх
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-3">
          <div className="table-shell">
            <Table>
              <THead>
                <TR>
                  <TH>Огноо</TH>
                  <TH>Хаанаас</TH>
                  <TH />
                  <TH>Хаана руу</TH>
                  <TH className="text-right">Дүн</TH>
                  <TH>Төлөв</TH>
                </TR>
              </THead>
              <TBody>
                {(history.data ?? []).length === 0 ? (
                  <EmptyRow colSpan={6} message="Шилжүүлгийн түүх байхгүй" />
                ) : (
                  (history.data ?? []).map((row) => (
                    <TR key={row.transfer_id}>
                      <TD className="whitespace-nowrap text-xs text-slate-500">
                        {formatDateTime(row.transfer_date)}
                      </TD>
                      <TD className="font-mono text-xs text-slate-600">{row.from_account_number}</TD>
                      <TD>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                      </TD>
                      <TD>
                        <p className="text-xs font-medium text-slate-800">{row.to_customer_name}</p>
                        <p className="font-mono text-[10px] text-slate-400">{row.to_account_number}</p>
                      </TD>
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
