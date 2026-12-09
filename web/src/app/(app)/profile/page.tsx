'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Mail, MapPin, Phone, Save, ShieldCheck, Wallet } from 'lucide-react';
import { apiPatch, saveSession, getToken } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, Customer } from '@/lib/types';
import { formatMoney, initials } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

export default function ProfilePage() {
  const me = useApi<Customer>('/api/auth/me');
  const accounts = useApi<Account[]>('/api/accounts');
  const [form, setForm] = useState({ name: '', phone: '', address: '', date_of_birth: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!me.data) return;
    setForm({
      name: me.data.name,
      phone: me.data.phone ?? '',
      address: me.data.address ?? '',
      date_of_birth: me.data.date_of_birth ?? '',
    });
  }, [me.data]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const updated = await apiPatch<Customer>('/api/auth/me', {
        name: form.name,
        phone: form.phone || null,
        address: form.address || null,
        date_of_birth: form.date_of_birth || null,
      });
      const token = getToken();
      if (token) saveSession(token, updated);
      toast.success('Профайл шинэчлэгдлээ');
      me.setData(updated);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Хадгалах боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  const total = (accounts.data ?? []).reduce((sum, account) => sum + Number(account.balance), 0);

  return (
    <>
      <PageHeader title="Профайл" description="Хувийн мэдээлэл, бүртгэлийн төлөв." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit p-6 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-indigo-50 text-2xl font-semibold text-indigo-700 ring-4 ring-indigo-100">
            {me.data ? initials(me.data.name) : 'ББ'}
          </div>
          <p className="mt-4 text-lg font-semibold text-slate-900">{me.data?.name ?? '—'}</p>
          <p className="text-xs text-slate-500">{me.data?.email}</p>
          <div className="mt-3 flex justify-center">
            <Badge tone={statusTone(me.data?.verification_status)}>
              <ShieldCheck className="mr-1 h-3 w-3" />
              {me.data?.verification_status ?? 'Тодорхойгүй'}
            </Badge>
          </div>

          <div className="mt-6 space-y-2 text-left text-xs text-slate-500">
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-slate-400" /> {me.data?.email ?? '—'}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-slate-400" /> {me.data?.phone ?? '—'}
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{me.data?.address ?? 'Хаяг бүртгэгдээгүй'}</span>
            </p>
          </div>

          <div className="mt-6 rounded-xl bg-slate-50 p-3 text-left">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Wallet className="h-3.5 w-3.5" /> Нийт үлдэгдэл
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{formatMoney(total)}</p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Мэдээлэл засах</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
              <Field label="Овог нэр" className="sm:col-span-2">
                <Input
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </Field>
              <Field label="Утас">
                <Input
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  placeholder="+976 9911 2233"
                />
              </Field>
              <Field label="Төрсөн өдөр">
                <Input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(event) => setForm({ ...form, date_of_birth: event.target.value })}
                />
              </Field>
              <Field label="Хаяг" className="sm:col-span-2">
                <Input
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                  placeholder="УБ, Сүхбаатар дүүрэг…"
                />
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" loading={busy}>
                  <Save className="h-4 w-4" />
                  Хадгалах
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Дансны төлөв</CardTitle>
        </CardHeader>
        <div className="divide-y divide-slate-100">
          {(accounts.data ?? []).map((account) => (
            <div key={account.account_id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">{account.account_type}</p>
                <p className="font-mono text-[11px] text-slate-400">{account.account_number}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-slate-900">
                  {formatMoney(Number(account.balance), account.currency)}
                </span>
                <Badge tone={statusTone(account.status)}>{account.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
