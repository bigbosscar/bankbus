'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { CreditCard, Lock, Plus, Trash2, Unlock } from 'lucide-react';
import { apiDelete, apiPatch, apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { Account, CardRow } from '@/lib/types';
import { formatDate, formatMoney, groupCard } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { Badge, statusTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/table';

const gradients: Record<string, string> = {
  'Visa Debit': 'from-indigo-600 via-indigo-500 to-violet-500',
  'Visa Credit': 'from-slate-900 via-slate-800 to-slate-700',
  Mastercard: 'from-sky-600 via-cyan-500 to-teal-400',
};

export default function CardsPage() {
  const cards = useApi<CardRow[]>('/api/cards');
  const accounts = useApi<Account[]>('/api/accounts');
  const [form, setForm] = useState({ accountId: '', cardType: 'Visa Debit' });
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  async function order(event: React.FormEvent) {
    event.preventDefault();
    if (!form.accountId) {
      toast.error('Данс сонгоно уу');
      return;
    }
    setCreating(true);
    try {
      await apiPost('/api/cards', { accountId: Number(form.accountId), cardType: form.cardType });
      toast.success('Карт амжилттай захиалагдлаа');
      cards.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Карт захиалах боломжгүй');
    } finally {
      setCreating(false);
    }
  }

  async function toggleStatus(card: CardRow) {
    setBusy(card.card_id);
    try {
      await apiPatch(`/api/cards/${card.card_id}`, {
        status: card.status === 'Active' ? 'Blocked' : 'Active',
      });
      toast.success(card.status === 'Active' ? 'Карт блоклогдлоо' : 'Карт нээгдлээ');
      cards.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Төлөв өөрчлөх боломжгүй');
    } finally {
      setBusy(null);
    }
  }

  async function remove(card: CardRow) {
    if (!window.confirm('Картыг устгах уу? Энэ үйлдлийг буцаах боломжгүй.')) return;
    setBusy(card.card_id);
    try {
      await apiDelete(`/api/cards/${card.card_id}`);
      toast.success('Карт устгагдлаа');
      cards.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Устгах боломжгүй');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Карт" description="Карт захиалах, блоклох, устгах." />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {cards.loading && !cards.data ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 2 }).map((_, index) => (
                <Skeleton key={index} className="h-52" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {(cards.data ?? []).map((card) => (
                <div key={card.card_id} className="overflow-hidden rounded-2xl shadow-sm">
                  <div
                    className={cn(
                      'relative bg-gradient-to-br p-5 text-white',
                      gradients[card.card_type] ?? gradients['Visa Debit'],
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-[11px] text-white/70">{card.card_type}</p>
                        <p className="mt-0.5 font-mono text-xs text-white/90">{card.account_number}</p>
                      </div>
                      <CreditCard className="h-6 w-6 text-white/80" />
                    </div>

                    <p className="mt-8 font-mono text-lg tracking-[0.18em]">
                      {groupCard(card.card_number)}
                    </p>

                    <div className="mt-5 flex items-end justify-between text-[11px]">
                      <div>
                        <p className="text-white/60">Хүчинтэй</p>
                        <p className="font-medium">{formatDate(card.expiry_date)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-white/60">Үлдэгдэл</p>
                        <p className="font-medium">
                          {formatMoney(Number(card.balance ?? 0), card.currency ?? 'MNT')}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'absolute top-4 right-14 rounded-full px-2 py-0.5 text-[10px] font-medium',
                        card.status === 'Active'
                          ? 'bg-emerald-400/20 text-emerald-100'
                          : 'bg-rose-400/25 text-rose-100',
                      )}
                    >
                      {card.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 border border-t-0 border-slate-200 bg-white px-3 py-2.5">
                    <Badge tone={statusTone(card.status)}>{card.status}</Badge>
                    <div className="flex-1" />
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={busy === card.card_id}
                      onClick={() => toggleStatus(card)}
                    >
                      {card.status === 'Active' ? (
                        <>
                          <Lock className="h-3.5 w-3.5" /> Блоклох
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" /> Нээх
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => remove(card)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Шинэ карт захиалах</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={order}>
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
              <Field label="Картын төрөл">
                <Select
                  value={form.cardType}
                  onChange={(event) => setForm({ ...form, cardType: event.target.value })}
                >
                  <option value="Visa Debit">Visa Debit</option>
                  <option value="Visa Credit">Visa Credit</option>
                  <option value="Mastercard">Mastercard</option>
                </Select>
              </Field>
              <Field label="Картын дугаар" hint="Luhn шалгалтад нийцсэн дугаар автоматаар үүснэ.">
                <div className="field bg-slate-50 text-slate-400">Автомат</div>
              </Field>
              <Button type="submit" className="w-full" loading={creating}>
                <Plus className="h-4 w-4" />
                Захиалах
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
