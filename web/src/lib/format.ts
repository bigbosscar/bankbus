export const symbols: Record<string, string> = { MNT: '₮', USD: '$', EUR: '€' };

export function formatNumber(value: number, fractionDigits = 2): string {
  return new Intl.NumberFormat('mn-MN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatMoney(value: number, currency = 'MNT'): string {
  const symbol = symbols[currency] ?? currency;
  if (currency === 'MNT') return `${formatNumber(value)}${symbol}`;
  const formatted = new Intl.NumberFormat('mn-MN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${symbol}${formatted}`;
}

export function formatMoneySpaced(value: number, currency = 'MNT'): string {
  const symbol = symbols[currency] ?? currency;
  return `${formatNumber(value)} ${symbol}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('mn-MN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('mn-MN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function monthLabel(month: string): string {
  const index = Number(month.slice(5, 7));
  return Number.isFinite(index) ? `${index}-р сар` : month;
}

export function maskCard(cardNumber: string): string {
  const digits = cardNumber.replace(/\s+/g, '');
  return `•••• ${digits.slice(-4)}`;
}

export function groupCard(cardNumber: string): string {
  return cardNumber.replace(/\s+/g, '').match(/.{1,4}/g)?.join('  ') ?? cardNumber;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function relativeTime(value: string): string {
  const date = new Date(value).getTime();
  const diff = Date.now() - date;
  const minutes = Math.round(diff / 60_000);

  if (minutes < 1) return 'Дөнгөж сая';
  if (minutes < 60) return `${minutes} минутын өмнө`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} цагийн өмнө`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} өдрийн өмнө`;
  return formatDate(value);
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}

export function todayInput(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
