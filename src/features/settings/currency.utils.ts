import type { SupportedCurrency } from '../../types/settings';

export const DEFAULT_CURRENCY: SupportedCurrency = 'INR';

export const CURRENCY_OPTIONS: {
  value: SupportedCurrency;
  label: string;
  symbol: string;
}[] = [
  { value: 'INR', label: 'INR (₹) — Indian Rupee', symbol: '₹' },
  { value: 'USD', label: 'USD ($) — US Dollar', symbol: '$' },
  { value: 'EUR', label: 'EUR (€) — Euro', symbol: '€' },
  { value: 'GBP', label: 'GBP (£) — British Pound', symbol: '£' },
  { value: 'AED', label: 'AED (د.إ) — UAE Dirham', symbol: 'د.إ' },
  { value: 'SGD', label: 'SGD (S$) — Singapore Dollar', symbol: 'S$' },
  { value: 'AUD', label: 'AUD (A$) — Australian Dollar', symbol: 'A$' },
  { value: 'CAD', label: 'CAD (C$) — Canadian Dollar', symbol: 'C$' },
  { value: 'JPY', label: 'JPY (¥) — Japanese Yen', symbol: '¥' },
];

export function formatCurrency(
  amount: number,
  currency: string = DEFAULT_CURRENCY,
): string {
  const numeric = Number(amount);
  const safeAmount = Number.isFinite(numeric) ? numeric : 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : undefined, {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}
