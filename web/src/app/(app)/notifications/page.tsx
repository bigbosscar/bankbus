'use client';

import { toast } from 'sonner';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { apiDelete, apiPatch, apiPost } from '@/lib/api';
import { useApi } from '@/lib/use-api';
import type { NotificationRow } from '@/lib/types';
import { relativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const tones: Record<string, string> = {
  Transaction: 'bg-indigo-50 text-indigo-600',
  Loan: 'bg-amber-50 text-amber-600',
  Scheduled: 'bg-sky-50 text-sky-600',
  Security: 'bg-rose-50 text-rose-600',
  Savings: 'bg-emerald-50 text-emerald-600',
};

export default function NotificationsPage() {
  const list = useApi<{ items: NotificationRow[]; unread: number }>('/api/notifications');

  async function markRead(row: NotificationRow) {
    try {
      await apiPatch(`/api/notifications/${row.notification_id}/read`);
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Алдаа');
    }
  }

  async function markAll() {
    try {
      await apiPost('/api/notifications/read-all');
      toast.success('Бүгд уншсан төлөвт шилжлээ');
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Алдаа');
    }
  }

  async function remove(row: NotificationRow) {
    try {
      await apiDelete(`/api/notifications/${row.notification_id}`);
      list.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Алдаа');
    }
  }

  return (
    <>
      <PageHeader
        title="Мэдэгдэл"
        description={`${list.data?.unread ?? 0} уншаагүй мэдэгдэл`}
        actions={
          <Button variant="secondary" size="sm" onClick={markAll}>
            <CheckCheck className="h-4 w-4" />
            Бүгдийг уншсан
          </Button>
        }
      />

      <div className="space-y-2">
        {list.loading && !list.data ? (
          Array.from({ length: 5 }).map((_, index) => (
            <Card key={index} className="h-20 animate-pulse" />
          ))
        ) : (list.data?.items ?? []).length === 0 ? (
          <Card className="p-10 text-center text-sm text-slate-400">Мэдэгдэл байхгүй</Card>
        ) : (
          (list.data?.items ?? []).map((row) => (
            <Card
              key={row.notification_id}
              className={cn(
                'flex items-start gap-3 p-4 transition',
                !row.is_read && 'border-indigo-200 bg-indigo-50/40',
              )}
            >
              <span
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                  tones[row.notification_type] ?? 'bg-slate-100 text-slate-500',
                )}
              >
                <Bell className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={row.is_read ? 'neutral' : 'purple'}>{row.notification_type}</Badge>
                  <span className="text-[11px] text-slate-400">{relativeTime(row.created_date)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{row.message}</p>
              </div>

              <div className="flex shrink-0 gap-1">
                {!row.is_read ? (
                  <Button variant="ghost" size="sm" onClick={() => markRead(row)}>
                    Уншсан
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Устгах"
                  className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  onClick={() => remove(row)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </>
  );
}
