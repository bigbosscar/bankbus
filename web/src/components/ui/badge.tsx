import * as React from 'react';
import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'purple';

const tones: Record<Tone, string> = {
  neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200',
  info: 'bg-sky-50 text-sky-700 ring-sky-200',
  purple: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
};

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function statusTone(status: string | null | undefined): Tone {
  const value = (status ?? '').toLowerCase();
  if (['active', 'completed', 'success', 'verified', 'closed', 'paid'].includes(value)) {
    return 'success';
  }
  if (['frozen', 'pending', 'scheduled', 'in progress'].includes(value)) return 'warning';
  if (['blocked', 'failed', 'cancelled', 'expired', 'overdue'].includes(value)) return 'danger';
  if (['open'].includes(value)) return 'info';
  return 'neutral';
}
