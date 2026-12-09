'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, Landmark, ShieldCheck, Sparkles } from 'lucide-react';
import { apiPost, getToken, saveSession } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface LoginResponse {
  token: string;
  customer: { customer_id: number; name: string; email: string };
}

const demos = [
  { email: 'batbayar@bankbus.mn', label: 'Батбаяр — 3 данс, зээл, карт' },
  { email: 'sarnai@bankbus.mn', label: 'Сарнай — шилжүүлэг хүлээн авсан' },
  { email: 'temuulen@bankbus.mn', label: 'Тэмүүлэн — хадгаламжтай' },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('batbayar@bankbus.mn');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) router.replace('/dashboard');
  }, [router]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await apiPost<LoginResponse>('/api/auth/login', { email, password });
      saveSession(result.token, result.customer);
      toast.success(`Тавтай морил, ${result.customer.name}!`);
      router.push('/dashboard');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Нэвтрэх боломжгүй');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-900 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl"
          aria-hidden
        />

        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 font-bold">ББ</span>
          <span className="text-lg font-semibold">Банк Бус</span>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl leading-tight font-semibold tracking-tight">
            Мөнгөө нэг дороос удирд.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Данс, шилжүүлэг, карт, зээл, хадгаламж — бүгд нэг дор. Бодит цагийн үлдэгдэл,
            ангилсан зарлага, товлосон төлбөр.
          </p>

          <div className="mt-8 space-y-3">
            {[
              { icon: ShieldCheck, text: 'JWT баталгаажуулалт, нэвтрэлтийн аудит' },
              { icon: Sparkles, text: '6 сарын урсгал, зарлагын ангилал' },
              { icon: Landmark, text: 'Зээл, хадгаламжийн автомат тооцоо' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 text-sm text-slate-300">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10">
                  <item.icon className="h-4 w-4 text-indigo-300" />
                </span>
                {item.text}
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} Банк Бус. Демо орчин — бодит мөнгө хөдөлдөггүй.
        </p>
      </div>

      <div className="flex w-full items-center justify-center px-5 py-10 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
              ББ
            </span>
            <span className="text-base font-semibold text-slate-900">Банк Бус</span>
          </div>

          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Нэвтрэх</h2>
          <p className="mt-1 mb-6 text-sm text-slate-500">Демо бүртгэлээр шууд туршина уу.</p>

          <form className="space-y-4" onSubmit={onSubmit}>
            <Field label="Имэйл">
              <Input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@bankbus.mn"
              />
            </Field>
            <Field label="Нууц үг">
              <Input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </Field>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Нэвтрэх
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6">
            <p className="mb-2 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Демо бүртгэлүүд
            </p>
            <div className="space-y-1.5">
              {demos.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => {
                    setEmail(demo.email);
                    setPassword('Password123!');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/50"
                >
                  <span className="font-medium text-slate-800">{demo.email}</span>
                  <span className="block text-[11px] text-slate-400">{demo.label}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Бүртгэл байхгүй юу?{' '}
            <Link href="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
              Шинээр бүртгүүлэх
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
