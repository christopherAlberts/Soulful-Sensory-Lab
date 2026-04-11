/** Lowercase ISO codes supported for Stripe Checkout `price_data.currency` (2-decimal minor units). */
export const ALLOWED_PAYMENT_CURRENCIES = [
  'zar',
  'usd',
  'eur',
  'gbp',
  'aud',
  'cad',
  'nzd',
  'chf',
  'sek',
  'nok',
  'dkk',
  'pln',
  'hkd',
  'sgd',
  'mxn',
  'brl',
  'inr',
] as const;

export type PaymentCurrency = (typeof ALLOWED_PAYMENT_CURRENCIES)[number];

const ALLOWED_SET = new Set<string>(ALLOWED_PAYMENT_CURRENCIES);

export function normalizePaymentCurrency(raw: string | undefined | null): PaymentCurrency | null {
  if (raw == null || typeof raw !== 'string') return null;
  const c = raw.trim().toLowerCase();
  return ALLOWED_SET.has(c) ? (c as PaymentCurrency) : null;
}

export function paymentCurrencyOrDefault(raw: string | undefined | null): PaymentCurrency {
  return normalizePaymentCurrency(raw) ?? 'zar';
}
