'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  CalendarClock,
  CreditCard,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PiggyBank,
  ReceiptText,
  Send,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { apiGet, clearSession, getStoredCustomer } from '@/lib/api';
import type { Customer, NotificationRow } from '@/lib/types';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

const groups: {
  title: string;
  items: { href: string; label: string; icon: typeof Wallet }[];
}[] = [
  {
    title: 'Үндсэн',
    items: [
      { href: '/dashboard', label: 'Хяналтын самбар', icon: LayoutDashboard },
      { href: '/accounts', label: 'Данс', icon: Wallet },
      { href: '/transactions', label: 'Гүйлгээ', icon: ArrowLeftRight },
      { href: '/transfers', label: 'Шилжүүлэг', icon: Send },
      { href: '/cards', label: 'Карт', icon: CreditCard },
    ],
  },
  {
    title: 'Санхүү',
    items: [
      { href: '/loans', label: 'Зээл', icon: Landmark },
      { href: '/savings', label: 'Хадгаламж', icon: PiggyBank },
      { href: '/bills', label: 'Төлбөр', icon: ReceiptText },
      { href: '/income', label: 'Орлого', icon: TrendingUp },
      { href: '/scheduled', label: 'Товлосон төлбөр', icon: CalendarClock },
    ],
  },
  {
    title: 'Бусад',
    items: [
      { href: '/beneficiaries', label: 'Хүлээн авагч', icon: Users },
      { href: '/notifications', label: 'Мэдэгдэл', icon: Bell },
      { href: '/support', label: 'Тусламж', icon: LifeBuoy },
      { href: '/profile', label: 'Профайл', icon: User },
      { href: '/security', label: 'Аюулгүй байдал', icon: ShieldCheck },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    setCustomer(getStoredCustomer<Customer>());
    apiGet<{ items: NotificationRow[]; unread: number }>('/api/notifications')
      .then((result) => setUnread(result.unread))
      .catch(() => undefined);
  }, [pathname]);

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-slate-900 text-slate-300 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500 text-sm font-bold text-white">
              ББ
            </span>
            <span className="text-base font-semibold text-white">Банк Бус</span>
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Цэс хаах"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="scrollbar-thin min-h-0 flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition',
                        active(item.href)
                          ? 'bg-indigo-500/15 font-medium text-white ring-1 ring-inset ring-indigo-500/30'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100',
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" />
                      <span className="flex-1">{item.label}</span>
                      {item.href === '/notifications' && unread > 0 ? (
                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {unread}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-700 text-xs font-semibold text-white">
              {customer ? initials(customer.name) : 'ББ'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{customer?.name ?? 'Хэрэглэгч'}</p>
              <p className="truncate text-[11px] text-slate-500">{customer?.email ?? ''}</p>
            </div>
            <button
              type="button"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              onClick={() => {
                clearSession();
                window.location.href = '/login';
              }}
              aria-label="Гарах"
              title="Гарах"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          aria-label="Цэс хаах"
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur lg:px-8">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Цэс нээх"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
              Банк Бус
            </p>
            <p className="truncate text-sm font-semibold text-slate-900">
              {groups.flatMap((group) => group.items).find((item) => active(item.href))?.label ??
                'Дижитал банк'}
            </p>
          </div>

          <Link
            href="/notifications"
            className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Мэдэгдэл"
          >
            <Bell className="h-5 w-5" />
            {unread > 0 ? (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            ) : null}
          </Link>

          <Link
            href="/profile"
            className="grid h-9 w-9 place-items-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200"
            aria-label="Профайл"
          >
            {customer ? initials(customer.name) : 'ББ'}
          </Link>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
