import { useMemo, useContext } from 'react';
import { Link } from 'react-router-dom';
import { DataContext } from '../context/DataContext';
import categorize from '../lib/categorize';
import InsightCards from '../components/Insights/InsightCards';
import CategoryBreakdown from '../components/Insights/CategoryBreakdown';

export default function InsightsDashboard() {
  const { transactions } = useContext(DataContext);

  const cleanedTransactions = useMemo(() => {
    if (!transactions) return [];
    return transactions.map((t) => ({
      ...t,
      category: t.category || categorize(t.Description),
    }));
  }, [transactions]);

  if (!cleanedTransactions || cleanedTransactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[60vh] animate-in fade-in duration-500">
        <div className="theme-card p-12 flex flex-col items-center max-w-md text-center border-[var(--color-fin-border)]">
          <div className="w-16 h-16 bg-[var(--color-fin-accent)]/10 flex items-center justify-center rounded-full mb-6 text-[var(--color-fin-accent)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
          </div>
          <h2 className="text-2xl font-black tracking-wider text-[var(--color-fin-text)] mb-2 uppercase">
            No Insights Found
          </h2>
          <p className="text-[var(--color-fin-muted)] mb-8 leading-relaxed min-h-[96px] flex items-center">
            Your insights playground is empty. Head over to settings to upload your transaction history or load demo data.
          </p>
          <Link to="/settings" className="retro-btn">Configure Settings</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <p className="text-[var(--color-fin-muted)] text-sm tracking-wider uppercase">
          Key observations from your financial data
        </p>
      </div>

      <div className="space-y-8">
        <div className="animate-in fade-in duration-500">
          <InsightCards transactions={cleanedTransactions} />
        </div>

        <div className="w-full animate-in fade-in duration-500">
          <CategoryBreakdown transactions={cleanedTransactions} />
        </div>
      </div>
    </div>
  );
}