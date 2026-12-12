/**
 * "≈ 563 ر.س" next to a price, in the currency picked from the navbar.
 * Informational only: courses are still charged in JOD (in person) or USD (live).
 * Renders nothing when the visitor's currency is the price's own currency.
 */
import type React from 'react';
import { useCurrency } from '@/context/CurrencyContext';
import { useLang } from '@/i18n/LanguageContext';
import { CURRENCY_RATES, convertPrice, formatPrice, type CurrencyCode } from '@/data/currency';

export function useLocalPrice(): (amount: { jod?: number | null; usd?: number | null }) => string | null {
  const { currency, rates } = useCurrency();
  const { lang } = useLang();
  return ({ jod, usd }) => {
    const source = jod != null ? 'JOD' : usd != null ? 'USD' : null;
    if (!source || currency === source) return null;
    const usdRate = rates?.USD ?? CURRENCY_RATES.USD;
    const baseJOD = jod != null ? jod : (usd as number) / usdRate;
    return formatPrice(convertPrice(baseJOD, currency, rates), currency, lang);
  };
}

export default function LocalPrice({ jod, usd, style, hideFor }: {
  jod?: number | null; usd?: number | null; style?: React.CSSProperties;
  /** Currencies for which the page already shows its own conversion (e.g. checkout's "≈ $X"). */
  hideFor?: CurrencyCode[];
}) {
  const { currency } = useCurrency();
  const { tr } = useLang();
  const local = useLocalPrice()({ jod, usd });
  if (!local || hideFor?.includes(currency)) return null;
  return (
    <span
      title={tr('سعر تقريبي بعملتك. الدفع يتم بالدينار الأردني للحضوري أو بالدولار للمباشر عن بُعد.', 'Approximate price in your currency. In-person courses are paid in JOD, live remote courses in USD.')}
      style={{ fontFamily: 'var(--font-ar)', fontSize: 12.5, fontWeight: 600, color: 'inherit', opacity: 0.8, whiteSpace: 'nowrap', ...style }}
    >
      ≈ {local}
    </span>
  );
}

/**
 * Headline price that follows the navbar currency: when the visitor picks another
 * currency, the big number becomes "≈ 1,150 ر.س" and the real charged price
 * ("تدفع 216 د.أ") moves to a small line underneath. Same currency → original only.
 */
export function SwitchingPrice({ jod, usd, original, mainStyle, subStyle }: {
  jod?: number | null; usd?: number | null;
  /** The price as charged, e.g. "216 د.أ" or "250 د.أ · $350". */
  original: React.ReactNode;
  mainStyle?: React.CSSProperties; subStyle?: React.CSSProperties;
}) {
  const { currency } = useCurrency();
  const { tr } = useLang();
  // Visitor's currency is one we actually charge in for this course → show the real price.
  const charged = (currency === 'JOD' && jod != null) || (currency === 'USD' && usd != null);
  const local = useLocalPrice()(jod != null ? { jod } : { usd });
  if (!local || charged) return <span style={mainStyle}>{original}</span>;
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
      <span style={mainStyle} title={tr('سعر تقريبي بعملتك', 'Approximate price in your currency')}>≈ {local}</span>
      <span style={{ fontFamily: 'var(--font-ar)', fontSize: 11.5, fontWeight: 600, opacity: 0.75, whiteSpace: 'nowrap', ...subStyle }}>
        {tr('تدفع', 'You pay')} {original}
      </span>
    </span>
  );
}
