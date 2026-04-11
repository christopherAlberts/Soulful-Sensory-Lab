export function formatMoneyFromCents(centsRaw: string | undefined, currencyRaw: string | undefined): string {
  const n = parseInt(String(centsRaw ?? '').trim(), 10);
  if (!Number.isFinite(n) || n < 0) return '—';
  const cur = (currencyRaw ?? 'zar').trim().toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur }).format(n / 100);
  } catch {
    return `—`;
  }
}

/** Fixed-point major amount for admin price input (2 decimal places). */
export function majorAmountStringFromCents(centsRaw: string | undefined, fallbackCents: string): string {
  const n = parseInt(String(centsRaw ?? fallbackCents).trim(), 10);
  if (!Number.isFinite(n) || n < 0) return '';
  return (n / 100).toFixed(2);
}

/** Parse typed major amount to integer minor units (e.g. 299.99 → 29999). */
export function majorAmountStringToCents(raw: string): number | null {
  const s = raw.trim().replace(/\s/g, '').replace(',', '.');
  if (!s) return null;
  const n = parseFloat(s);
  if (!Number.isFinite(n) || n < 0) return null;
  const cents = Math.round(n * 100);
  if (cents > Number.MAX_SAFE_INTEGER) return null;
  return cents;
}
