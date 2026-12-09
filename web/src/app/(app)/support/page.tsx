'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { LifeBuoy, Send } from 'lucide-react';
import { apiPatch, apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { SupportTicket } from '@/lib/types';
import { formatDateTime } from '@/lib/format';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/select';

export default function SupportPage() {
  const tickets = useApi<SupportTicket[]>('/api/support-tickets');
  const [form, setForm] = useState({ subject: '', message: '' });
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await apiPost('/api/support-tickets', form);
      toast.success('Хүсэлт илгээгдлээ');
      setForm({ subject: '', message: '' });
      tickets.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Илгээх боломжгүй');
    } finally {
      setBusy(false);
    }
  }

  async function close(ticket: SupportTicket) {
    try {
      await apiPatch(`/api/support-tickets/${ticket.ticket_id}`, { status: 'Closed' });
      toast.success('Хүсэлт хаагдлаа');
      tickets.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Хаах боломжгүй');
    }
  }

  return (
    <>
      <PageHeader title="Тусламж" description="Асуулт, гомдлоо илгээж, хариуг хянана." />

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="h-fit lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-indigo-500" />
              Шинэ хүсэлт
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={submit}>
              <Field label="Гарчиг">
                <Input
                  required
                  minLength={3}
                  value={form.subject}
                  onChange={(event) => setForm({ ...form, subject: event.target.value })}
                  placeholder="Картын гүйлгээ баталгаажаагүй"
                />
              </Field>
              <Field label="Мессеж" hint="10+ тэмдэгт">
                <Textarea
                  required
                  minLength={10}
                  value={form.message}
                  onChange={(event) => setForm({ ...form, message: event.target.value })}
                  placeholder="Асуудлаа дэлгэрэнгүй бичнэ үү…"
                />
              </Field>
              <Button type="submit" className="w-full" loading={busy}>
                <Send className="h-4 w-4" />
                Илгээх
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-3">
          {(tickets.data ?? []).length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-400">Хүсэлт байхгүй</Card>
          ) : (
            (tickets.data ?? []).map((ticket) => (
              <Card key={ticket.ticket_id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{ticket.subject}</p>
                      <Badge tone={statusTone(ticket.status)}>{ticket.status}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      #{ticket.ticket_id} · {formatDateTime(ticket.created_date)}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{ticket.message}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => close(ticket)}>
                    Хаах
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </>
  );
}
