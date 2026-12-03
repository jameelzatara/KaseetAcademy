/**
 * "≈ 563 ر.س" next to a price, in the currency picked from the navbar.
 * Informational only: courses are still charged in JOD (in person) or USD (live).
 * Renders nothing when the visitor's currency is the price's own currency.
 */
import type React from 'react';
import { useCurrency } from '@/context/CurrencyContext';
import { CURRENCY_RATES, convertPrice, formatPrice, type CurrencyCode } from '@/data/currency';

export function useLocalPrice(): (amount: { jod?: number | null; usd?: number | null }) => string | null {
  const { currency, rates } = useCurrency();
  return ({ jod, usd }) => {
    const source = jod != null ? 'JOD' : usd != null ? 'USD' : null;
    if (!source || currency === source) return null;
    const usdRate = rates?.USD ?? CURRENCY_RATES.USD;
    const baseJOD = jod != null ? jod : (usd as number) / usdRate;
    return formatPrice(convertPrice(baseJOD, currency, rates), currency);
  };
}

export default function LocalPrice({ jod, usd, style, hideFor }: {
  jod?: number | null; usd?: number | null; style?: React.CSSProperties;
  /** Currencies for which the page already shows its own conversion (e.g. checkout's "≈ $X"). */
  hideFor?: CurrencyCode[];
}) {
  const { currency } = useCurrency();
  const local = useLocalPrice()({ jod, usd });
  if (!local || hideFor?.includes(currency)) return null;
  return (
    <span
      dir="rtl"
      title="سعر تقريبي بعملتك. الدفع يتم بالدينار الأردني للحضوري أو بالدولار للأونلاين."
      style={{ fontFamily: "'Tajawal', sans-serif", fontSize: 12.5, fontWeight: 600, color: 'inherit', opacity: 0.8, whiteSpace: 'nowrap', ...style }}
    >
      ≈ {local}
    </span>
  );
}
