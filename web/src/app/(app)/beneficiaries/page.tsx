'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { apiDelete, apiPatch, apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Beneficiary } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { EmptyRow, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

const empty = { beneficiaryName: '', accountNumber: '', bankName: 'Банк Бус' };

export default function BeneficiariesPage() {
  const list = useApi<Beneficiary[]>('/api/beneficiaries');
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (editingId) {
        await apiPatch(`/api/beneficiaries/${editingId}`, form);
        toast.success('Хүлээн авагч шинэчлэгдлээ');
      } else {
        await apiPost('/api/beneficiaries', form);
        toast.success('Хүлээн авагч нэмэгдлээ');
      }
      setForm(empty);
      setEditingId(null);
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Хадгалах боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: Beneficiary) {
    if (!window.confirm(`${row.beneficiary_name}-г устгах уу?`)) return;
    try {
      await apiDelete(`/api/beneficiaries/${row.beneficiary_id}`);
      toast.success('Устгагдлаа');
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Устгах боломжгүй');
    }
  }

  return (
    <>
      <PageHeader
        title="Хүлээн авагч"
        description="Байнгын хүлээн авагчдыг хадгалаад шилжүүлэг хийхэд ашиглана."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-500" />
              {editingId ? 'Засах' : 'Шинэ хүлээн авагч'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={submit}>
              <Field label="Нэр">
                <Input
                  required
                  value={form.beneficiaryName}
                  onChange={(event) => setForm({ ...form, beneficiaryName: event.target.value })}
                  placeholder="Сарнай Ганбат"
                />
              </Field>
              <Field label="Дансны дугаар">
                <Input
                  required
                  value={form.accountNumber}
                  onChange={(event) => setForm({ ...form, accountNumber: event.target.value })}
                  placeholder="5020000001"
                />
              </Field>
              <Field label="Банк">
                <Input
                  required
                  value={form.bankName}
                  onChange={(event) => setForm({ ...form, bankName: event.target.value })}
                  placeholder="Банк Бус"
                />
              </Field>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" loading={busy}>
                  <Plus className="h-4 w-4" />
                  {editingId ? 'Хадгалах' : 'Нэмэх'}
                </Button>
                {editingId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setEditingId(null);
                      setForm(empty);
                    }}
                  >
                    Болих
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="table-shell lg:col-span-2">
          <Table>
            <THead>
              <TR>
                <TH>Нэр</TH>
                <TH>Данс</TH>
                <TH>Банк</TH>
                <TH>Нэмсэн</TH>
                <TH className="text-right">Үйлдэл</TH>
              </TR>
            </THead>
            <TBody>
              {(list.data ?? []).length === 0 ? (
                <EmptyRow colSpan={5} message="Хүлээн авагч бүртгэгдээгүй" />
              ) : (
                (list.data ?? []).map((row) => (
                  <TR key={row.beneficiary_id}>
                    <TD className="font-medium text-slate-800">{row.beneficiary_name}</TD>
                    <TD className="font-mono text-xs text-slate-500">{row.account_number}</TD>
                    <TD className="text-xs text-slate-600">{row.bank_name}</TD>
                    <TD className="text-xs text-slate-400">{formatDate(row.created_date)}</TD>
                    <TD>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Засах"
                          onClick={() => {
                            setEditingId(row.beneficiary_id);
                            setForm({
                              beneficiaryName: row.beneficiary_name,
                              accountNumber: row.account_number,
                              bankName: row.bank_name,
                            });
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Устгах"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => remove(row)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
    </>
  );
}
