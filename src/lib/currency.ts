import { BaseCurrency, SupportedCurrency } from '../types/workspace';

export interface CurrencyMeta {
  code: SupportedCurrency;
  name: string;
  symbol: string;
  rateFromUSD: number;
}

export const CURRENCIES: Record<SupportedCurrency, CurrencyMeta> = {
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', rateFromUSD: 1.0 },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', rateFromUSD: 0.92 },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', rateFromUSD: 0.79 },
  TRY: { code: 'TRY', name: 'Turkish Lira', symbol: '₺', rateFromUSD: 34.45 },
  JPY: { code: 'JPY', name: 'Japanese Yen', symbol: '¥', rateFromUSD: 154.2 },
  AED: { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', rateFromUSD: 3.67 },
  INR: { code: 'INR', name: 'Indian Rupee', symbol: '₹', rateFromUSD: 84.4 },
  CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', rateFromUSD: 1.39 },
  AUD: { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', rateFromUSD: 1.52 },
  SGD: { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', rateFromUSD: 1.34 },
};

export const CURRENCY_LIST: SupportedCurrency[] = Object.keys(CURRENCIES) as SupportedCurrency[];
export const BASE_CURRENCIES: BaseCurrency[] = ['USD', 'EUR', 'GBP', 'TRY'];

export type FxRatesMap = Record<SupportedCurrency, number>;

export function getDefaultRatesFromUSD(): FxRatesMap {
  const map = {} as FxRatesMap;
  for (const code of CURRENCY_LIST) {
    map[code] = CURRENCIES[code].rateFromUSD;
  }
  return map;
}

export async function fetchLiveFxRates(): Promise<{ ratesFromUSD: FxRatesMap; source: 'live' | 'fallback'; updatedAt: string }> {
  const fallback = getDefaultRatesFromUSD();
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) throw new Error('FX endpoint unavailable');
    const json = (await res.json()) as { rates?: Record<string, number>; time_last_update_utc?: string };
    if (!json.rates) throw new Error('Invalid FX payload');
    const next = { ...fallback };
    for (const code of CURRENCY_LIST) {
      const rate = json.rates[code];
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
        next[code] = rate;
      }
    }
    return {
      ratesFromUSD: next,
      source: 'live',
      updatedAt: json.time_last_update_utc || new Date().toUTCString(),
    };
  } catch {
    return {
      ratesFromUSD: fallback,
      source: 'fallback',
      updatedAt: 'Standard Reference Rates',
    };
  }
}

export function computeRateToBase(
  fromCurrency: SupportedCurrency,
  baseCurrency: BaseCurrency,
  ratesFromUSD: FxRatesMap
): number {
  const fromUsd = ratesFromUSD[fromCurrency] || 1;
  const baseUsd = ratesFromUSD[baseCurrency] || 1;
  return Number((baseUsd / fromUsd).toFixed(6));
}

export function convertCurrency(
  amount: number,
  fromCurrency: SupportedCurrency,
  toCurrency: SupportedCurrency,
  ratesFromUSD: FxRatesMap
): number {
  const rate = computeRateToBase(fromCurrency, toCurrency as BaseCurrency, ratesFromUSD);
  return Number((amount * rate).toFixed(2));
}

export function formatMoney(amount: number, currency: SupportedCurrency): string {
  const decimals = currency === 'JPY' ? 0 : 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    const sym = CURRENCIES[currency]?.symbol ?? currency;
    return `${sym}${amount.toFixed(decimals)}`;
  }
}
