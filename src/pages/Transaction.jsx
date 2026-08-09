import { useState, useMemo, useContext } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { parse } from 'date-fns';
import { DataContext } from '../context/DataContext';
import { useModal } from '../context/ModalContext';
import categorize from '../lib/categorize';

const CATEGORY_ICONS = {
  Food: '🍔',
  Transport: '✈️',
  Shopping: '🛒',
  Income: '💰',
  Bills: '📄',
  Entertainment: '🎬',
  Health: '🏥',
  Other: '📌',
};

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Income', 'Bills', 'Entertainment', 'Health', 'Other'];

function EditModal({ transaction, onSave, onClose }) {
  const [form, setForm] = useState({
    Date: transaction.Date,
    Description: transaction.Description,
    Amount: transaction.originalAmount ?? transaction.Amount,
    category: transaction.category || '',
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSave = () => {
    if (!form.Date || !form.Description || form.Amount === '') return;
    onSave({ ...transaction, ...form, Amount: Number(form.Amount) });
  };

  return createPortal(
    <div className="theme-overlay" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
      <div className="theme-card p-6 md:p-8 max-w-md w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        <h3 id="edit-modal-title" className="text-xl font-black uppercase tracking-widest text-[var(--color-fin-text)] mb-6">
          Edit Transaction
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Date</label>
            <input
              type="text"
              name="Date"
              value={form.Date}
              onChange={handleChange}
              placeholder="dd/MM/yyyy"
              className="retro-input p-3 w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Description</label>
            <input
              type="text"
              name="Description"
              value={form.Description}
              onChange={handleChange}
              className="retro-input p-3 w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Select Category</label>
            <select className="retro-input p-3 w-full" name="category" value={form.category} onChange={handleChange}>
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">
              Amount {transaction.originalCurrency ? `(${transaction.originalCurrency.symbol || transaction.originalCurrency.code})` : ''}
            </label>
            <input type="number" name="Amount" value={form.Amount} onChange={handleChange} className="retro-input p-3 w-full" />
            <p className="text-xs text-[var(--color-fin-muted)] mt-1">Use negative value for expenses</p>
          </div>
        </div>

        <div className="flex justify-end gap-4 mt-8">
          <button
            onClick={onClose}
            className="px-6 py-3 border border-[var(--color-fin-border)] text-[var(--color-fin-muted)] hover:text-[var(--color-fin-text)] hover:border-[var(--color-fin-accent)] font-bold uppercase tracking-wider transition-colors rounded-lg"
          >
            Cancel
          </button>
          <button onClick={handleSave} className="retro-btn">Save Changes</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function Transaction() {
  const { transactions, currency, deleteTransaction, updateTransaction } = useContext(DataContext);
  const { showModal } = useModal();

  const [searchTerm, setSearchTerm] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sortBy, setSortBy] = useState('date-desc');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 50;

  // ── Wrapper handlers that reset pagination synchronously on filter change ──
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleDatePresetChange = (e) => {
    setDatePreset(e.target.value);
    setCurrentPage(1);
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setCurrentPage(1);
  };

  const handleMinAmountChange = (e) => {
    setMinAmount(e.target.value);
    setCurrentPage(1);
  };

  const handleMaxAmountChange = (e) => {
    setMaxAmount(e.target.value);
    setCurrentPage(1);
  };

  const handleToggleCategory = (category) => {
    setSelectedCategories((prev) => (prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]));
    setCurrentPage(1);
  };

  const allCategories = useMemo(() => {
    const cats = new Set();
    transactions?.forEach((t) => cats.add(t.category || categorize(t.Description)));
    return Array.from(cats).sort();
  }, [transactions]);

  const getDateRange = (preset) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    switch (preset) {
      case 'today':
        return { start: today, end: new Date(today.getTime() + 86400000) };
      case 'yesterday': {
        const yesterday = new Date(today.getTime() - 86400000);
        return { start: yesterday, end: today };
      }
      case 'this-week': {
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        return { start: weekStart, end: new Date() };
      }
      case 'last-week': {
        const lastWeekEnd = new Date(today);
        lastWeekEnd.setDate(today.getDate() - today.getDay());
        const lastWeekStart = new Date(lastWeekEnd);
        lastWeekStart.setDate(lastWeekEnd.getDate() - 7);
        return { start: lastWeekStart, end: lastWeekEnd };
      }
      case 'this-month':
        return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date() };
      case 'last-month': {
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        return { start: lastMonth, end: lastMonthEnd };
      }
      case 'last-3-months': {
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        return { start: threeMonthsAgo, end: new Date() };
      }
      case 'this-year':
        return { start: new Date(now.getFullYear(), 0, 1), end: new Date() };
      default:
        return null;
    }
  };

  const { filteredTransactions, originalIndices } = useMemo(() => {
    if (!transactions) return { filteredTransactions: [], originalIndices: [] };

    let indexed = transactions.map((t, i) => ({ t, i }));

    if (searchTerm) {
      indexed = indexed.filter(({ t }) => (t.Description || t.description || '').toLowerCase().includes(searchTerm.toLowerCase()));
    }

    if (datePreset !== 'all') {
      const dateRange = getDateRange(datePreset);
      if (dateRange) {
        indexed = indexed.filter(({ t }) => {
          try {
            const transactionDate = parse(t.Date || t.date, 'dd/MM/yyyy', new Date());
            return transactionDate >= dateRange.start && transactionDate <= dateRange.end;
          } catch {
            return true;
          }
        });
      }
    }

    if (selectedCategories.length > 0) {
      indexed = indexed.filter(({ t }) => selectedCategories.includes(t.category || categorize(t.Description)));
    }

    if (minAmount !== '' || maxAmount !== '') {
      indexed = indexed.filter(({ t }) => {
        const amount = Math.abs(Number(t.Amount));
        const min = minAmount !== '' ? Number(minAmount) : -Infinity;
        const max = maxAmount !== '' ? Number(maxAmount) : Infinity;
        return amount >= min && amount <= max;
      });
    }

    indexed.sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return parse(a.t.Date || a.t.date, 'dd/MM/yyyy', new Date()) - parse(b.t.Date || b.t.date, 'dd/MM/yyyy', new Date());
        case 'date-desc':
          return parse(b.t.Date || b.t.date, 'dd/MM/yyyy', new Date()) - parse(a.t.Date || a.t.date, 'dd/MM/yyyy', new Date());
        case 'amount-asc':
          return Number(a.t.Amount) - Number(b.t.Amount);
        case 'amount-desc':
          return Number(b.t.Amount) - Number(a.t.Amount);
        case 'category':
          return (a.t.category || categorize(a.t.Description)).localeCompare(b.t.category || categorize(b.t.Description));
        default:
          return 0;
      }
    });

    return {
      filteredTransactions: indexed.map(({ t }) => t),
      originalIndices: indexed.map(({ i }) => i),
    };
  }, [transactions, searchTerm, datePreset, selectedCategories, sortBy, minAmount, maxAmount]);

  const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE);

  // ── Compute effective page (clamps if currentPage > totalPages) ──
  const effectiveCurrentPage = useMemo(() => {
    if (currentPage > totalPages && totalPages > 0) {
      return totalPages;
    }
    return currentPage;
  }, [currentPage, totalPages]);

  const paginatedTransactions = filteredTransactions.slice(
    (effectiveCurrentPage - 1) * ITEMS_PER_PAGE,
    effectiveCurrentPage * ITEMS_PER_PAGE,
  );

  const clearFilters = () => {
    setSearchTerm('');
    setDatePreset('all');
    setSelectedCategories([]);
    setSortBy('date-desc');
    setMinAmount('');
    setMaxAmount('');
    setCurrentPage(1);
  };

  const handleDelete = (filteredIdx) => {
    const originalIdx = originalIndices[filteredIdx];
    showModal({
      type: 'confirm',
      message: 'Are you sure you want to delete this transaction? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: () => deleteTransaction(originalIdx),
    });
  };

  const handleEdit = (filteredIdx) => setEditingIndex(filteredIdx);

  const handleSaveEdit = (updatedTransaction) => {
    const originalIdx = originalIndices[editingIndex];
    updateTransaction(originalIdx, updatedTransaction);
    setEditingIndex(null);
  };

  const exportToCSV = () => {
    if (!filteredTransactions.length) return;
    const headers = ['Date', 'Description', 'Amount', 'Category'];
    const rows = filteredTransactions.map((item) => [item.Date, item.Description, item.Amount, item.category || categorize(item.Description)]);
    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'findash-transactions.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!transactions || transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[60vh]">
        <div className="theme-card p-12 flex flex-col items-center max-w-md text-center border-[var(--color-fin-border)] animate-in fade-in zoom-in-95 duration-500">
          <div className="w-16 h-16 bg-[var(--color-fin-accent)]/10 flex items-center justify-center rounded-full mb-6 text-[var(--color-fin-accent)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"></line>
              <line x1="8" y1="12" x2="21" y2="12"></line>
              <line x1="8" y1="18" x2="21" y2="18"></line>
              <line x1="3" y1="6" x2="3.01" y2="6"></line>
              <line x1="3" y1="12" x2="3.01" y2="12"></line>
              <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
          </div>
          <h2 className="text-2xl font-black tracking-wider text-[var(--color-fin-text)] mb-2 uppercase">No Transactions</h2>
          <p className="text-[var(--color-fin-muted)] mb-8 leading-relaxed min-h-[96px] flex items-center">
            No transactions found. Upload your data to view the history.
          </p>
          <Link to="/settings" className="retro-btn">Configure Settings</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {editingIndex !== null && (
        <EditModal transaction={filteredTransactions[editingIndex]} onSave={handleSaveEdit} onClose={() => setEditingIndex(null)} />
      )}

      <div className="retro-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[var(--color-fin-accent)] text-lg font-black uppercase tracking-widest">Filters & Search</h2>
          <button onClick={clearFilters} className="text-xs text-[var(--color-fin-muted)] hover:text-[var(--color-fin-accent)] uppercase tracking-wider font-bold transition-colors">
            Clear All
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Search Description</label>
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="retro-input p-3 w-full"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Time Period</label>
            <select value={datePreset} onChange={handleDatePresetChange} className="retro-input p-3 w-full">
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="this-week">This Week</option>
              <option value="last-week">Last Week</option>
              <option value="this-month">This Month</option>
              <option value="last-month">Last Month</option>
              <option value="last-3-months">Last 3 Months</option>
              <option value="this-year">This Year</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Min Amount</label>
            <input type="number" placeholder="Min" value={minAmount} onChange={handleMinAmountChange} className="retro-input p-3 w-full" />
          </div>

          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Max Amount</label>
            <input type="number" placeholder="Max" value={maxAmount} onChange={handleMaxAmountChange} className="retro-input p-3 w-full" />
          </div>

          <div>
            <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Sort By</label>
            <select value={sortBy} onChange={handleSortChange} className="retro-input p-3 w-full">
              <option value="date-desc">Date (Newest First)</option>
              <option value="date-asc">Date (Oldest First)</option>
              <option value="amount-desc">Amount (High to Low)</option>
              <option value="amount-asc">Amount (Low to High)</option>
              <option value="category">Category (A-Z)</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs text-[var(--color-fin-muted)] uppercase tracking-wider font-bold mb-2">Filter by Category</label>
          <div className="flex flex-wrap gap-2">
            {allCategories.map((category) => (
              <button
                key={category}
                onClick={() => handleToggleCategory(category)}
                className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-sm border transition-colors ${
                  selectedCategories.includes(category)
                    ? 'bg-[var(--color-fin-accent)] text-[var(--color-fin-text-inverse)] border-[var(--color-fin-accent)]'
                    : 'bg-[var(--color-fin-surface-2)] text-[var(--color-fin-text)] border-[var(--color-fin-border)] hover:border-[var(--color-fin-accent)]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 text-sm text-[var(--color-fin-muted)]">
          Showing <span className="text-[var(--color-fin-accent)] font-bold">{filteredTransactions.length}</span> of{' '}
          <span className="font-bold">{transactions.length}</span> transactions
        </div>
      </div>

      <div className="retro-card overflow-x-auto">
        <div className="flex justify-end items-center px-4 pt-4">
          <button onClick={exportToCSV} className="retro-btn px-3 py-2 text-sm">Export CSV</button>
        </div>
        <table className="table w-full border-collapse">
          <thead>
            <tr className="bg-[var(--color-fin-surface-2)] text-[var(--color-fin-accent)] border-b border-[var(--color-fin-border)] uppercase tracking-widest text-sm">
              <th className="py-4 px-6 font-bold">Date</th>
              <th className="py-4 px-6 font-bold">Description</th>
              <th className="py-4 px-6 font-bold text-right">Amount</th>
              <th className="py-4 px-6 font-bold">Category</th>
              <th className="py-4 px-6 font-bold text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedTransactions.map((data, i) => {
              const globalIdx = (effectiveCurrentPage - 1) * ITEMS_PER_PAGE + i;
              return (
                <tr key={globalIdx} className="border-b border-[var(--color-fin-border)]/50 hover:bg-[var(--color-fin-surface-soft)] transition-colors">
                  <td className="py-4 px-6 text-[var(--color-fin-muted)] whitespace-nowrap">{data.Date}</td>
                  <td className="py-4 px-6 font-medium max-w-sm truncate text-[var(--color-fin-text)]" title={data.Description}>
                    {data.Description}
                  </td>
                  <td className={`py-4 px-6 font-black text-right whitespace-nowrap ${Number(data.Amount) > 0 ? 'text-[#00C49F]' : 'text-[var(--color-fin-text)]'}`}>
                    {Number(data.Amount) > 0 ? '+' : ''}
                    {data.Currency?.symbol || currency.symbol}
                    {Math.abs(Number(data.Amount)).toFixed(2)}
                  </td>
                  <td className="py-4 px-6">
                    <span className="bg-[var(--color-fin-surface-2)] text-[var(--color-fin-text)] px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-sm border border-[var(--color-fin-border)] flex items-center gap-2 w-fit">
                      <span>{CATEGORY_ICONS[data.category] || CATEGORY_ICONS[categorize(data.Description)] || '📌'}</span>
                      {data.category || categorize(data.Description)}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleEdit(globalIdx)}
                        title="Edit transaction"
                        aria-label="Edit transaction"
                        className="p-2 rounded-sm border border-[var(--color-fin-border)] bg-[var(--color-fin-surface-2)] text-[var(--color-fin-muted)] hover:text-[var(--color-fin-accent)] hover:border-[var(--color-fin-accent)] transition-colors"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDelete(globalIdx)}
                        title="Delete transaction"
                        aria-label="Delete transaction"
                        className="p-2 rounded-sm border border-[var(--color-fin-border)] bg-[var(--color-fin-surface-2)] text-[var(--color-fin-muted)] hover:text-red-500 hover:border-red-500 transition-colors"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between retro-card p-4">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={effectiveCurrentPage === 1}
            className="px-4 py-2 bg-[var(--color-fin-surface-2)] text-[var(--color-fin-text)] font-bold uppercase tracking-wider rounded-sm border border-[var(--color-fin-border)] hover:border-[var(--color-fin-accent)] hover:text-[var(--color-fin-accent)] transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            Previous
          </button>
          <div className="text-sm font-bold text-[var(--color-fin-muted)] uppercase tracking-widest">
            Page <span className="text-[var(--color-fin-accent)]">{effectiveCurrentPage}</span> of {totalPages}
          </div>
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={effectiveCurrentPage === totalPages}
            className="px-4 py-2 bg-[var(--color-fin-surface-2)] text-[var(--color-fin-text)] font-bold uppercase tracking-wider rounded-sm border border-[var(--color-fin-border)] hover:border-[var(--color-fin-accent)] hover:text-[var(--color-fin-accent)] transition-colors disabled:opacity-50 disabled:pointer-events-none"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}