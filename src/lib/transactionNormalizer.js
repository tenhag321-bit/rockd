import categorize from './categorize';

// Native ID generation — replaces the `uuid` package
const makeId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

function toDDMMYYYY(date) {
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return null;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return null;
  }
}

export function normalizeTransaction(input = {}, opts = {}) {
  const src = input || {};

  const Description = src.Description || src.description || '';

  // Date: prefer existing dd/MM/yyyy, else convert ISO-like fields
  let DateVal = src.Date || src.date || null;
  if (!DateVal && src.dateISO) DateVal = toDDMMYYYY(src.dateISO);
  if (!DateVal && src.createdAt) DateVal = toDDMMYYYY(src.createdAt);

  // Amount: coerce to numeric (preserve sign)
  let rawAmt = src.Amount ?? src.amount ?? '';
  if (typeof rawAmt === 'string') rawAmt = rawAmt.replace(/,/g, '');
  const num = Number(rawAmt);
  const Amount = Number.isFinite(num) ? num : 0;

  const cat = src.category || src.Category || (Description ? categorize(Description) : 'Other');
  const Currency = src.Currency || src.currency || opts.currency || null;

  return {
    // preserve original display shape used widely in the app
    Date: DateVal || '',
    Description,
    Amount,
    // standardized lowercase key
    category: cat,
    Currency,
    id: src.id || makeId(),
    createdAt: src.createdAt || src.created_at || new Date().toISOString(),
    updatedAt:
      opts.source === 'edit'
        ? new Date().toISOString()
        : src.updatedAt || src.updated_at || new Date().toISOString(),
    source: src.source || opts.source || 'unknown',
  };
}

export function normalizeTransactions(arr = [], opts = {}) {
  if (!Array.isArray(arr)) return [];
  return arr.map((t) => normalizeTransaction(t, opts));
}

export default normalizeTransaction;