'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { KeyRound, Laptop, ShieldCheck } from 'lucide-react';
import { apiPatch } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { LoginHistoryRow } from '@/lib/types';
import { formatDateTime } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { EmptyRow, TBody, TD, TH, THead, TR, Table } from '@/components/ui/table';

export default function SecurityPage() {
  const history = useApi<LoginHistoryRow[]>('/api/auth/login-history');
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (form.newPassword !== form.confirm) {
      toast.error('Шинэ нууц үг таарахгүй байна');
      return;
    }
    setBusy(true);
    try {
      await apiPatch('/api/auth/me/password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success('Нууц үг солигдлоо');
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Нууц үг солих боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Аюулгүй байдал" description="Нэвтрэлтийн түүх, нууц үгийн тохиргоо." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-500" />
              Нууц үг солих
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={changePassword}>
              <Field label="Одоогийн нууц үг">
                <Input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={form.currentPassword}
                  onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
                />
              </Field>
              <Field label="Шинэ нууц үг" hint="8+ тэмдэгт">
                <Input
                  required
                  minLength={8}
                  type="password"
                  autoComplete="new-password"
                  value={form.newPassword}
                  onChange={(event) => setForm({ ...form, newPassword: event.target.value })}
                />
              </Field>
              <Field label="Шинэ нууц үг давтах">
                <Input
                  required
                  minLength={8}
                  type="password"
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={(event) => setForm({ ...form, confirm: event.target.value })}
                />
              </Field>
              <Button type="submit" className="w-full" loading={busy}>
                <ShieldCheck className="h-4 w-4" />
                Солих
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card className="flex items-start gap-3 p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-medium text-slate-900">JWT баталгаажуулалт идэвхтэй</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Токен 7 хоног хүчинтэй. Нэвтрэлт бүр login_history хүснэгтэд бүртгэгдэнэ.
              </p>
            </div>
          </Card>

          <div className="table-shell">
            <Table>
              <THead>
                <TR>
                  <TH>Огноо</TH>
                  <TH>Төхөөрөмж</TH>
                  <TH>Үр дүн</TH>
                </TR>
              </THead>
              <TBody>
                {(history.data ?? []).length === 0 ? (
                  <EmptyRow colSpan={3} message="Нэвтрэлтийн түүх байхгүй" />
                ) : (
                  (history.data ?? []).map((row) => (
                    <TR key={row.login_history_id}>
                      <TD className="whitespace-nowrap text-xs text-slate-500">
                        {formatDateTime(row.login_time)}
                      </TD>
                      <TD className="text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Laptop className="h-3.5 w-3.5 text-slate-400" />
                          {row.device_info ?? 'Тодорхойгүй'}
                        </span>
                      </TD>
                      <TD>
                        <Badge tone={statusTone(row.result)}>{row.result}</Badge>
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
