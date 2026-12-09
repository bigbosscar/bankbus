'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight } from 'lucide-react';
import { apiPost, getToken, saveSession } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface RegisterResponse {
  token: string;
  customer: { customer_id: number; name: string; email: string };
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) router.replace('/dashboard');
  }, [router]);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (form.password !== form.confirm) {
      toast.error('Нууц үг таарахгүй байна');
      return;
    }

    setLoading(true);
    try {
      const result = await apiPost<RegisterResponse>('/api/auth/register', {
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
      });
      saveSession(result.token, result.customer);
      toast.success('Бүртгэл амжилттай. Харилцах данс нээгдлээ.');
      router.push('/dashboard');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Бүртгүүлэх боломжгүй');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/login" className="mb-8 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
            ББ
          </span>
          <span className="text-base font-semibold text-slate-900">Банк Бус</span>
        </Link>

        <div className="card-surface p-6 lg:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Шинэ бүртгэл</h1>
          <p className="mt-1 mb-6 text-sm text-slate-500">
            Бүртгүүлэхэд тань автоматаар Харилцах данс нээгдэнэ.
          </p>

          <form className="space-y-4" onSubmit={onSubmit}>
            <Field label="Овог нэр">
              <Input
                required
                minLength={2}
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Батбаяр Дорж"
              />
            </Field>
            <Field label="Имэйл">
              <Input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="you@bankbus.mn"
              />
            </Field>
            <Field label="Утасны дугаар" hint="Заавал биш">
              <Input
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="+976 9911 2233"
              />
            </Field>
            <Field label="Нууц үг" hint="8+ тэмдэгт">
              <Input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
              />
            </Field>
            <Field label="Нууц үг давтах">
              <Input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.confirm}
                onChange={(event) => update('confirm', event.target.value)}
              />
            </Field>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Бүртгүүлэх
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Бүртгэл байгаа юу?{' '}
          <Link href="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Нэвтрэх
          </Link>
        </p>
      </div>
    </div>
  );
}
