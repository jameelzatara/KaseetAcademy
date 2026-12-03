import React, { createContext, useContext, useState, useCallback } from 'react';
import { CURRENCY_LIST, CURRENCY_RATES, type CurrencyCode } from '../data/currency';
import { useExchangeRates } from '../hooks/useExchangeRates';

const LS_KEY = 'kaseet-currency';

function readStored(): CurrencyCode {
  try {
    const v = localStorage.getItem(LS_KEY);
    if (v && (CURRENCY_LIST as string[]).includes(v)) return v as CurrencyCode;
  } catch { /* SSR / private-browsing — ignore */ }
  return 'USD';
}

interface CurrencyCtx {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  /** Units of each currency per 1 JOD — live from /api/rates, fixed table as fallback. Fetched once for the whole site. */
  rates: Record<CurrencyCode, number>;
}

const CurrencyContext = createContext<CurrencyCtx>({
  currency: 'USD',
  setCurrency: () => {},
  rates: CURRENCY_RATES,
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(readStored);
  const { rates } = useExchangeRates();

  const setCurrency = useCallback((c: CurrencyCode) => {
    try { localStorage.setItem(LS_KEY, c); } catch { /* ignore */ }
    setCurrencyState(c);
  }, []);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, rates: rates ?? CURRENCY_RATES }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
