import { useState, useMemo, useContext } from 'react';
import { Link } from 'react-router-dom';
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
} from 'recharts';
import { parse, format, isValid } from 'date-fns';
import { TrendingUp, TrendingDown, PiggyBank, Plus, X } from 'lucide-react';
import { DataContext } from '../context/DataContext';
import categorize from '../lib/categorize';

const CHART_COLORS = ['#8B5CF6', '#D946EF', '#38BDF8', '#2DD4BF', '#F472B6', '#FBBF24', '#A3E635'];

const tooltipStyle = {
  background: 'rgba(16, 17, 20, 0.92)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: 12,
  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
  backdropFilter: 'blur(8px)',
  fontSize: 12,
};

const axisTick = { fill: '#71717a', fontSize: 12 };

const legendFormatter = (value) => (
  <span style={{ color: '#a1a1aa', fontSize: 12 }}>{value}</span>
);

export default function Dashboard() {
  const { transactions, currency, addTransaction } = useContext(DataContext);

  const [showForm, setShowForm] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState({
    Date: format(new Date(), 'dd/MM/yyyy'),
    Description: '',
    Amount: '',
  });
  const [transactionType, setTransactionType] = useState('expense');

  const handleQuickAdd = (e) => {
    e.preventDefault();
    setErrorMsg('');

    const description = form.Description.trim();
    const amount = Number(form.Amount);

    if (!form.Date || !description || !form.Amount) {
      setErrorMsg('Please fill all fields before adding a transaction.');
      return;
    }
    if (!Number.isFinite(amount) || amount === 0) {
      setErrorMsg('Enter a valid non-zero amount.');
      return;
    }
    if (typeof addTransaction !== 'function') {
      setErrorMsg('Transaction service is unavailable. Please refresh and try again.');
      return;
    }

    addTransaction({
      Date: form.Date,
      Description: description,
      Amount: transactionType === 'expense' ? -Math.abs(amount) : Math.abs(amount),
      category: categorize(description),
      Currency: currency,
    });

    setForm({ Date: format(new Date(), 'dd/MM/yyyy'), Description: '', Amount: '' });
    setSuccessMsg('Transaction added!');
    setShowForm(false);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const totalIncome = useMemo(
    () => transactions?.reduce((acc, t) => (Number(t.Amount) > 0 ? acc + Number(t.Amount) : acc), 0) || 0,
    [transactions],
  );

  const totalExpense = useMemo(
    () => transactions?.reduce((acc, t) => (Number(t.Amount) < 0 ? acc + Number(t.Amount) : acc), 0) || 0,
    [transactions],
  );

  const savings = useMemo(() => totalIncome + totalExpense, [totalIncome, totalExpense]);

  const categoryData = useMemo(
    () =>
      transactions
        ?.filter((t) => Number(t.Amount) < 0)
        .reduce((acc, t) => {
          const cat = t.category || categorize(t.Description);
          acc[cat] = (acc[cat] || 0) + Math.abs(Number(t.Amount));
          return acc;
        }, {}) || {},
    [transactions],
  );

  const chartData = useMemo(
    () => Object.entries(categoryData).map(([name, value]) => ({ name, value })),
    [categoryData],
  );

  const getMonth = (dateStr) => {
    try {
      if (!dateStr) return 'Unknown';
      const date = parse(dateStr, 'dd/MM/yyyy', new Date());
      if (!isValid(date)) return 'Unknown';
      return format(date, 'MMM yyyy');
    } catch {
      return 'Unknown';
    }
  };

  const barData = useMemo(() => {
    const months =
      transactions?.reduce((acc, t) => {
        const month = getMonth(t.Date);
        if (!acc[month]) acc[month] = { month, income: 0, spent: 0 };
        const amt = Math.abs(Number(t.Amount));
        if (Number(t.Amount) > 0) acc[month].income += amt;
        else acc[month].spent += amt;
        return acc;
      }, {}) || {};
    return Object.values(months);
  }, [transactions]);

  return (
    <>
      <div className="space-y-8 animate-in fade-in duration-500">
        {transactions && transactions.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              <div className="fin-metric-card h-full animate-in fade-in duration-500">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest uppercase text-[var(--color-fin-muted)] mb-1">Income</p>
                    <p className="text-[#2DD4BF] text-3xl font-black">
                      {currency.symbol}
                      {totalIncome.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl" style={{ background: 'rgba(45,212,191,0.1)', border: '1px solid rgba(45,212,191,0.2)' }}>
                    <TrendingUp className="w-5 h-5 text-[#2DD4BF]" />
                  </div>
                </div>
                <p className="text-xs text-[var(--color-fin-muted)]">Total income received</p>
              </div>

              <div className="fin-metric-card h-full animate-in fade-in duration-500">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest uppercase text-[var(--color-fin-muted)] mb-1">Spent</p>
                    <p className="text-[#FF6B6B] text-3xl font-black">
                      {currency.symbol}
                      {Math.abs(totalExpense).toFixed(2)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl" style={{ background: 'rgba(255,107,107,0.1)', border: '1px solid rgba(255,107,107,0.2)' }}>
                    <TrendingDown className="w-5 h-5 text-[#FF6B6B]" />
                  </div>
                </div>
                <p className="text-xs text-[var(--color-fin-muted)]">Total expenses tracked</p>
              </div>

              <div className="fin-metric-card h-full animate-in fade-in duration-500">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest uppercase text-[var(--color-fin-muted)] mb-1">Savings</p>
                    <p className="text-[#38BDF8] text-3xl font-black">
                      {currency.symbol}
                      {savings.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl" style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)' }}>
                    <PiggyBank className="w-5 h-5 text-[#38BDF8]" />
                  </div>
                </div>
                <p className="text-xs text-[var(--color-fin-muted)]">Net savings balance</p>
              </div>
            </div>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <div className="retro-card p-5 flex flex-col min-h-[420px] h-full">
                <h3 className="fin-section-title px-1">Spending by Category</h3>
                <ResponsiveContainer width="100%" height={340}>
                  <PieChart>
                    <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={95} outerRadius={135} paddingAngle={3} cornerRadius={6} stroke="none">
                      {chartData.map((entry, index) => (
                        <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#e4e4e7' }} labelStyle={{ color: '#a1a1aa' }} />
                    <Legend iconType="circle" iconSize={8} formatter={legendFormatter} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="retro-card p-5 flex flex-col min-h-[420px] h-full">
                <h3 className="fin-section-title px-1">Monthly Overview</h3>
                <ResponsiveContainer width="100%" height={340}>
                  <BarChart data={barData} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.06)" vertical={false} />
                    <XAxis dataKey="month" tick={axisTick} axisLine={false} tickLine={false} />
                    <YAxis tick={axisTick} axisLine={false} tickLine={false} width={48} />
                    <Tooltip cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }} contentStyle={tooltipStyle} itemStyle={{ color: '#e4e4e7' }} labelStyle={{ color: '#a1a1aa' }} />
                    <Legend iconType="circle" iconSize={8} formatter={legendFormatter} />
                    <Bar dataKey="income" name="Income" fill="#2DD4BF" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    <Bar dataKey="spent" name="Spent" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full min-h-[78vh] pt-10 animate-in fade-in duration-500">
            <div className="theme-card p-12 flex flex-col items-center max-w-md text-center border-[var(--color-fin-border)] transition-all duration-300 hover:border-[var(--color-fin-accent)]">
              <div className="w-16 h-16 bg-[var(--color-fin-accent)]/10 flex items-center justify-center rounded-full mb-6 text-[var(--color-fin-accent)]">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
              </div>
              <h2 className="text-2xl font-black tracking-wider text-[var(--color-fin-text)] mb-2 uppercase">No Data Found</h2>
              <p className="text-[var(--color-fin-muted)] mb-8 leading-relaxed min-h-[88px] flex items-center justify-center">
                Upload your transaction history from settings to start tracking your finances.
              </p>
              <Link to="/settings" className="retro-btn">Configure Settings</Link>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={() => { setErrorMsg(''); setShowForm(!showForm); }}
        aria-label={showForm ? 'Close quick add form' : 'Quick add transaction'}
        className="fixed bottom-8 right-8 z-50 w-14 h-14 rounded-full bg-[var(--color-fin-accent)] text-white flex items-center justify-center shadow-lg hover:bg-[var(--color-fin-accent-strong)] transition-all duration-200 hover:scale-110"
      >
        {showForm ? <X className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
      </button>

      {successMsg && (
        <div className="fixed bottom-24 right-8 z-50 rounded-xl border border-green-500/40 bg-[var(--color-fin-surface)] px-4 py-3 text-sm font-bold text-green-400 shadow-lg">
          {successMsg}
        </div>
      )}

      {showForm && (
        <div className="theme-overlay" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="theme-card p-6 w-full max-w-md mx-4 animate-in fade-in duration-200">
            <h3 className="text-[var(--color-fin-accent)] font-bold tracking-widest text-sm uppercase mb-4">Quick Add Transaction</h3>
            <form onSubmit={handleQuickAdd} className="flex flex-col gap-3">
              <input type="date" required className="retro-input p-3 w-full"
                onChange={(e) => { if (!e.target.value) return; const [y, m, d] = e.target.value.split('-'); setForm({ ...form, Date: `${d}/${m}/${y}` }); }}
                value={form.Date.split('/').reverse().join('-')} />
              <input type="text" required placeholder="Description e.g. Swiggy" className="retro-input p-3 w-full"
                value={form.Description} onChange={(e) => setForm({ ...form, Description: e.target.value })} />
              <div className="flex rounded-xl overflow-hidden border border-[var(--color-fin-border)]">
                <button type="button" onClick={() => setTransactionType('expense')}
                  className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-colors ${transactionType === 'expense' ? 'bg-[#FF6B6B] text-white' : 'bg-[var(--color-fin-surface-2)] text-[var(--color-fin-muted)] hover:text-[var(--color-fin-text)]'}`}>
                  Expense
                </button>
                <button type="button" onClick={() => setTransactionType('income')}
                  className={`flex-1 py-3 text-sm font-bold uppercase tracking-wider transition-colors ${transactionType === 'income' ? 'bg-[#2DD4BF] text-black' : 'bg-[var(--color-fin-surface-2)] text-[var(--color-fin-muted)] hover:text-[var(--color-fin-text)]'}`}>
                  Income
                </button>
              </div>
              <input type="number" placeholder="e.g., 450" required step="0.01" className="retro-input p-3 w-full"
                value={form.Amount} onChange={(e) => setForm({ ...form, Amount: e.target.value })} />
              {errorMsg && <p className="text-red-400 text-xs">{errorMsg}</p>}
              <div className="flex gap-3 mt-2">
                <button type="submit" className="retro-btn flex-1">Add</button>
                <button type="button" onClick={() => { setErrorMsg(''); setShowForm(false); }}
                  className="flex-1 px-4 py-2 border border-[var(--color-fin-border)] text-[var(--color-fin-muted)] hover:text-[var(--color-fin-text)] transition-colors font-bold uppercase tracking-wider text-sm rounded-lg">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}