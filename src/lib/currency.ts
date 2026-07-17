const INR_TO_USD = Number(process.env.NEXT_PUBLIC_INR_TO_USD_RATE) || 83;

export type Currency = 'INR' | 'USD';

const CURRENCY_CONFIG: Record<Currency, { symbol: string; locale: string; code: string }> = {
  INR: { symbol: '₹', locale: 'en-IN', code: 'INR' },
  USD: { symbol: '$', locale: 'en-US', code: 'USD' },
};

let _detected: Currency | null = null;

export function detectCurrency(): Currency {
  if (typeof window === 'undefined') return 'INR';

  const stored = localStorage.getItem('mediscan-currency') as Currency | null;
  if (stored === 'INR' || stored === 'USD') return stored;

  // Timezone is more reliable than browser language for geo-detection
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR';
  } catch {}

  const lang = navigator.language || '';
  if (lang.startsWith('en-US')) return 'USD';

  return 'INR';
}

export function getCurrency(): Currency {
  if (!_detected) _detected = detectCurrency();
  return _detected;
}

export function setCurrency(c: Currency): void {
  _detected = c;
  if (typeof window !== 'undefined') {
    localStorage.setItem('mediscan-currency', c);
  }
}

export function inrToUsd(inr: number): number {
  return Math.round(inr / INR_TO_USD * 100) / 100;
}

export function inrToUsdRounded(inr: number): number {
  const usd = inr / INR_TO_USD;
  if (usd < 10) return Math.round(usd);
  return Math.round(usd);
}

export function formatPrice(amountInInr: number): string {
  const c = getCurrency();
  const cfg = CURRENCY_CONFIG[c];

  if (c === 'USD') {
    const usd = inrToUsdRounded(amountInInr);
    return `${cfg.symbol}${usd.toLocaleString(cfg.locale)}`;
  }

  return `${cfg.symbol}${amountInInr.toLocaleString(cfg.locale)}`;
}

export function formatPriceRaw(amount: number, currency: Currency): string {
  const cfg = CURRENCY_CONFIG[currency];
  return `${cfg.symbol}${amount.toLocaleString(cfg.locale)}`;
}

export function getDisplayAmount(amountInInr: number): { amount: number; currency: Currency } {
  const c = getCurrency();
  if (c === 'USD') {
    return { amount: inrToUsdRounded(amountInInr), currency: 'USD' };
  }
  return { amount: amountInInr, currency: 'INR' };
}

export function formatPricePerCredit(priceInInr: number, credits: number, overrideCurrency?: Currency): string {
  const c = overrideCurrency ?? getCurrency();
  const cfg = CURRENCY_CONFIG[c];

  if (c === 'USD') {
    const perCredit = Math.round(priceInInr / INR_TO_USD / credits);
    return `${cfg.symbol}${perCredit}`;
  }

  return `${cfg.symbol}${Math.round(priceInInr / credits)}`;
}
