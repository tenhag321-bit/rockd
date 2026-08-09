import { useEffect, useMemo, useState } from 'react';
import normalizeTransaction, { normalizeTransactions } from '../lib/transactionNormalizer';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './useAuth';
import { DataContext } from './DataContext';
import { CURRENCIES } from '../lib/Currencies';

const DEFAULT_CURRENCY = CURRENCIES[0];
const RATES_CACHE_KEY = 'findash-exchange-rates';
const RATES_TTL_MS = 60 * 60 * 1000; // 1 hour

function readRatesCache() {
  try {
    const cached = JSON.parse(window.localStorage.getItem(RATES_CACHE_KEY) || 'null');
    if (cached?.rates && cached?.timestamp && Date.now() - cached.timestamp < RATES_TTL_MS) {
      return cached.rates;
    }
  } catch {
    /* ignore corrupted cache */
  }
  return null;
}

function writeRatesCache(rates) {
  try {
    window.localStorage.setItem(RATES_CACHE_KEY, JSON.stringify({ timestamp: Date.now(), rates }));
  } catch {
    /* ignore storage failures */
  }
}

function deriveSymbols(rates) {
  const symbols = {};
  Object.keys(rates).forEach((code) => {
    try {
      const formatted = new Intl.NumberFormat('en', {
        style: 'currency',
        currency: code,
        minimumFractionDigits: 0,
      }).format(0);
      symbols[code] = formatted.replace(/[\d,.\s]/g, '').trim();
    } catch {
      symbols[code] = code;
    }
  });
  return symbols;
}

// Handles both a stored object (jsonb column) and a plain code string (text column)
function sanitizeStoredCurrency(value) {
  if (!value) return null;
  if (typeof value === 'string') {
    return CURRENCIES.find((c) => c.code === value) || { code: value, symbol: value };
  }
  if (typeof value === 'object' && value.code) return value;
  return null;
}

export function AppContext({ children }) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);
  const [currencySymbols, setCurrencySymbols] = useState({});
  const [exchangeRates, setExchangeRates] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  // ── Exchange rates (cached 1h) ─────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    const loadRates = async () => {
      const cached = readRatesCache();
      if (cached) {
        if (isMounted) {
          setExchangeRates(cached);
          setCurrencySymbols(deriveSymbols(cached));
        }
        return;
      }

      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (!res.ok) throw new Error(`Exchange rate API failed with status: ${res.status}`);
        const data = await res.json();
        if (!data || data.result === 'error' || !data.rates) {
          throw new Error(data?.['error-type'] || 'Invalid response from exchange rate API');
        }
        writeRatesCache(data.rates);
        if (isMounted) {
          setExchangeRates(data.rates);
          setCurrencySymbols(deriveSymbols(data.rates));
        }
      } catch (err) {
        if (import.meta.env.DEV) console.error('Failed to fetch exchange rates:', err);
      }
    };

    loadRates();
    return () => { isMounted = false; };
  }, []);

  // ── Per-user data ──────────────────────────────────────────────────────────
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      if (!user) {
        setTransactions([]);
        setCurrency(DEFAULT_CURRENCY);
        setLoadingData(false);
        return;
      }

      setLoadingData(true);

      try {
        const { data: settingsData } = await supabase
          .from('user_settings')
          .select('currency')
          .eq('user_id', user.id)
          .single();

        const storedCurrency = sanitizeStoredCurrency(settingsData?.currency);

        if (storedCurrency) {
          setCurrency(storedCurrency);
        } else {
          await supabase.from('user_settings').insert({ user_id: user.id, currency: DEFAULT_CURRENCY });
        }

        const { data: txData } = await supabase
          .from('transactions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (!isMounted) return;

        if (txData) {
          const mappedTx = txData.map((t) => ({
            id: t.id,
            Date: t.date,
            Amount: t.amount,
            Description: t.description,
            category: t.category,
            Currency: t.currency,
          }));
          setTransactions(normalizeTransactions(mappedTx, { currency: storedCurrency || DEFAULT_CURRENCY }));
        }
      } catch (err) {
        if (import.meta.env.DEV) console.error('Error loading data from Supabase:', err);
      } finally {
        if (isMounted) setLoadingData(false);
      }
    }

    loadData();
    return () => { isMounted = false; };
  }, [user]);

  // ── Currency ───────────────────────────────────────────────────────────────
  const updateCurrency = async (selectedCurrency) => {
    if (!selectedCurrency || selectedCurrency.code === currency.code) return;

    const enrichedCurrency = {
      ...selectedCurrency,
      symbol: selectedCurrency.symbol || currencySymbols[selectedCurrency.code] || selectedCurrency.code,
    };

    setCurrency(enrichedCurrency);

    if (user) {
      const { error } = await supabase
        .from('user_settings')
        .upsert({ user_id: user.id, currency: enrichedCurrency }, { onConflict: 'user_id' });
      if (error && import.meta.env.DEV) console.error('Error saving currency preference:', error);
    }
  };

  // ── CRUD (accepts id or legacy index) ─────────────────────────────────────
  const addTransaction = async (newTransaction) => {
    const normalized = normalizeTransaction(newTransaction, { currency, source: 'manual' });

    if (user) {
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          date: normalized.Date,
          amount: normalized.Amount,
          description: normalized.Description,
          category: normalized.category,
          currency: normalized.Currency,
        })
        .select()
        .single();

      if (error) throw error;
      if (data) normalized.id = data.id;
    }

    setTransactions((prev) => [...prev, normalized]);
    return normalized;
  };

  const updateTransaction = async (indexOrId, updatedTransaction) => {
    const targetTx =
      typeof indexOrId === 'number' ? transactions[indexOrId] : transactions.find((t) => t.id === indexOrId);
    if (!targetTx) return;

    const originalCurrency = targetTx.Currency || currency;
    const normalized = normalizeTransaction(
      { ...updatedTransaction, Currency: originalCurrency },
      { currency: originalCurrency, source: 'edit' },
    );

    if (targetTx.id && user) {
      normalized.id = targetTx.id;
      const { error } = await supabase
        .from('transactions')
        .update({
          date: normalized.Date,
          amount: normalized.Amount,
          description: normalized.Description,
          category: normalized.category,
          currency: normalized.Currency,
        })
        .eq('id', targetTx.id);
      if (error) throw error;
    }

    setTransactions((prev) =>
      targetTx.id
        ? prev.map((t) => (t.id === targetTx.id ? normalized : t))
        : prev.map((t, i) => (i === indexOrId ? normalized : t)),
    );
  };

  const deleteTransaction = async (indexOrId) => {
    const txToDelete =
      typeof indexOrId === 'number' ? transactions[indexOrId] : transactions.find((t) => t.id === indexOrId);
    if (!txToDelete) return;

    if (txToDelete.id && user) {
      const { error } = await supabase.from('transactions').delete().eq('id', txToDelete.id);
      if (error) throw error;
    }

    setTransactions((prev) =>
      txToDelete.id ? prev.filter((t) => t.id !== txToDelete.id) : prev.filter((_, i) => i !== indexOrId),
    );
  };

  // ── Converted view of transactions for the UI ─────────────────────────────
  const displayTransactions = useMemo(() => {
    if (!transactions) return [];

    return transactions.map((t) => {
      const origCode = t.Currency?.code || currency.code;
      let convertedAmt = t.Amount;

      if (exchangeRates && origCode !== currency.code) {
        const parsed = Number(t.Amount);
        if (!Number.isNaN(parsed)) {
          convertedAmt = (parsed / (exchangeRates[origCode] || 1)) * (exchangeRates[currency.code] || 1);
        }
      }

      return {
        ...t,
        originalAmount: t.Amount,
        originalCurrency: t.Currency || currency,
        Amount: convertedAmt,
        Currency: currency,
      };
    });
  }, [transactions, currency, exchangeRates]);

  return (
    <DataContext.Provider
      value={{
        transactions: displayTransactions,
        setTransactions,
        currency,
        updateCurrency,
        deleteTransaction,
        addTransaction,
        updateTransaction,
        loadingData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}