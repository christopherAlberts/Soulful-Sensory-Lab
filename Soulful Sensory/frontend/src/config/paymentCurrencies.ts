/** Options for admin payment currency (must stay in sync with backend ALLOWED_PAYMENT_CURRENCIES). */
export const PAYMENT_CURRENCY_OPTIONS = [
  { value: 'zar', label: 'ZAR — South African rand' },
  { value: 'usd', label: 'USD — US dollar' },
  { value: 'eur', label: 'EUR — Euro' },
  { value: 'gbp', label: 'GBP — British pound' },
  { value: 'aud', label: 'AUD — Australian dollar' },
  { value: 'cad', label: 'CAD — Canadian dollar' },
  { value: 'nzd', label: 'NZD — New Zealand dollar' },
  { value: 'chf', label: 'CHF — Swiss franc' },
  { value: 'sek', label: 'SEK — Swedish krona' },
  { value: 'nok', label: 'NOK — Norwegian krone' },
  { value: 'dkk', label: 'DKK — Danish krone' },
  { value: 'pln', label: 'PLN — Polish złoty' },
  { value: 'hkd', label: 'HKD — Hong Kong dollar' },
  { value: 'sgd', label: 'SGD — Singapore dollar' },
  { value: 'mxn', label: 'MXN — Mexican peso' },
  { value: 'brl', label: 'BRL — Brazilian real' },
  { value: 'inr', label: 'INR — Indian rupee' },
] as const;

export const DEFAULT_PAYMENT_CURRENCY = 'zar';

export const DEFAULT_PRICE_CENTS_DISPLAY = '29999';
