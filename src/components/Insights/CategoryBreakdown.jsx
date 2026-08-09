import { useMemo, useContext } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { DataContext } from '../../context/DataContext';
import categorize from '../../lib/categorize';

export default function CategoryBreakdown({ transactions }) {
  const { theme } = useTheme();
  const { currency } = useContext(DataContext);

  const categories = useMemo(() => {
    const totals = {};
    let totalExpenseSum = 0;

    transactions.forEach((t) => {
      const amt = Number(t.Amount) || 0;
      if (amt < 0) {
        const absAmt = Math.abs(amt);
        const categoryKey = (t.category || categorize(t.Description)).toLowerCase();
        totals[categoryKey] = (totals[categoryKey] || 0) + absAmt;
        totalExpenseSum += absAmt;
      }
    });

    const colorMap =
      theme === 'light'
        ? {
            bills: '#8B5CF6',
            food: '#A78BFA',
            health: '#D946EF',
            shopping: '#E879F9',
            transport: '#C4B5FD',
            other: '#DDD6FE',
          }
        : {
            bills: '#ef4444',
            food: '#3b82f6',
            health: '#a855f7',
            shopping: '#ec4899',
            transport: '#10b981',
            other: '#f59e0b',
          };

    const formatLabel = (str) => str.charAt(0).toUpperCase() + str.slice(1);

    return Object.entries(totals)
      .map(([categoryKey, amount]) => {
        const percentage = totalExpenseSum > 0 ? Math.round((amount / totalExpenseSum) * 100) : 0;
        return { displayLabel: formatLabel(categoryKey), amount, percentage, color: colorMap[categoryKey] || '#64748b' };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, theme]);

  const symbol = currency?.symbol || '₹';

  return (
    <div className="theme-card rounded-xl p-6 h-full">
      <div className="mb-6">
        <h3 className="text-base font-bold text-[var(--color-fin-text)] mb-1">Full Category Breakdown</h3>
        <p className="text-xs text-[var(--color-fin-muted)]">Ranked contribution distribution analysis</p>
      </div>

      <div className="space-y-5 max-h-[340px] overflow-y-auto pr-1">
        {categories.length === 0 ? (
          <p className="text-xs text-[var(--color-fin-muted)] py-4 text-center">No expenditure metrics discovered.</p>
        ) : (
          categories.map((item, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--color-fin-muted)] font-mono w-4">{idx + 1}</span>
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-[var(--color-fin-text)] font-medium">{item.displayLabel}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[var(--color-fin-text)] font-semibold">{symbol}{item.amount.toFixed(2)}</span>
                  <span className="text-[var(--color-fin-muted)] text-[10px] font-mono">{item.percentage}%</span>
                </div>
              </div>

              <div className="w-full bg-[var(--color-fin-surface-2)] rounded-full h-1.5 overflow-hidden border border-[var(--color-fin-border)]/40">
                <div className="h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${item.percentage}%`, backgroundColor: item.color }} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}