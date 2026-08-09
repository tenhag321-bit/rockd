import { useMemo, useContext } from 'react';
import { ShoppingBag, PiggyBank, TrendingUp, Target, Calendar, DollarSign } from 'lucide-react';
import { parse, format } from 'date-fns';
import { useTheme } from '../../context/ThemeContext';
import { DataContext } from '../../context/DataContext';

export default function InsightCards({ transactions }) {
  const { theme } = useTheme();
  const { currency } = useContext(DataContext);

  const metrics = useMemo(() => {
    let income = 0;
    let expenses = 0;
    const categoryTotals = {};
    const monthlyData = {};

    transactions.forEach((t) => {
      const amt = Number(t.Amount) || 0;
      const category = t.category || 'Other';

      let monthYear = 'Active Period';
      if (t.Date) {
        try {
          const parsedDate = parse(t.Date, 'dd/MM/yyyy', new Date());
          monthYear = format(parsedDate, 'MMM yyyy');
        } catch {
          const fallbackDate = new Date(t.Date);
          if (!isNaN(fallbackDate.getTime())) {
            monthYear = fallbackDate.toLocaleString('default', { month: 'short', year: 'numeric' });
          }
        }
      }

      if (amt > 0) {
        income += amt;
        if (!monthlyData[monthYear]) monthlyData[monthYear] = { income: 0, expense: 0, totalActivity: 0 };
        monthlyData[monthYear].income += amt;
        monthlyData[monthYear].totalActivity += amt;
      } else if (amt < 0) {
        const absAmt = Math.abs(amt);
        expenses += absAmt;
        categoryTotals[category] = (categoryTotals[category] || 0) + absAmt;
        if (!monthlyData[monthYear]) monthlyData[monthYear] = { income: 0, expense: 0, totalActivity: 0 };
        monthlyData[monthYear].expense += absAmt;
        monthlyData[monthYear].totalActivity += absAmt;
      }
    });

    let topCategory = 'None';
    let topCatAmt = 0;
    Object.entries(categoryTotals).forEach(([cat, val]) => {
      if (val > topCatAmt) { topCatAmt = val; topCategory = cat; }
    });

    const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;

    let mostActiveMonth = 'N/A';
    let maxActivity = 0;
    Object.entries(monthlyData).forEach(([m, obj]) => {
      if (obj.totalActivity > maxActivity) { maxActivity = obj.totalActivity; mostActiveMonth = m; }
    });

    const uniqueMonthsCount = Object.keys(monthlyData).length || 1;
    const avgMonthlyIncome = Math.round(income / uniqueMonthsCount);

    const sortedMonths = Object.keys(monthlyData).sort((a, b) => new Date(a) - new Date(b));

    let monthOnMonthChange = null;
    let prevMonthLabel = null;
    if (sortedMonths.length >= 2) {
      const currentMonth = sortedMonths[sortedMonths.length - 1];
      const previousMonth = sortedMonths[sortedMonths.length - 2];
      const currentExpense = monthlyData[currentMonth].expense;
      const previousExpense = monthlyData[previousMonth].expense;
      prevMonthLabel = previousMonth;
      if (previousExpense > 0) {
        monthOnMonthChange = Math.round(((currentExpense - previousExpense) / previousExpense) * 100);
      }
    }

    return { topCategory, topCatAmt, savingsRate, netSavings: income - expenses, totalIncome: income, totalExpenses: expenses, mostActiveMonth, avgMonthlyIncome, monthOnMonthChange, prevMonthLabel };
  }, [transactions]);

  const symbol = currency?.symbol || '₹';

  const cardConfig = [
    {
      title: 'TOP SPENDING CATEGORY',
      value: metrics.topCategory,
      subtitle: `${symbol}${metrics.topCatAmt.toFixed(2)} spent — your biggest expense bucket.`,
      icon: <ShoppingBag className="w-5 h-5" style={{ color: theme === 'light' ? '#8B5CF6' : '#60A5FA' }} />,
    },
    {
      title: 'SAVINGS RATE',
      value: `${metrics.savingsRate}%`,
      subtitle: metrics.savingsRate >= 20 ? "Great job! You're saving above the recommended 20% threshold." : 'Try reducing non-essential expenses to hit a 20% safety margin.',
      icon: <PiggyBank className="w-5 h-5" style={{ color: theme === 'light' ? '#A78BFA' : '#F472B6' }} />,
    },
    {
      title: 'MONTH-ON-MONTH EXPENSES',
      value: metrics.monthOnMonthChange !== null ? `${metrics.monthOnMonthChange > 0 ? '+' : ''}${metrics.monthOnMonthChange}%` : 'N/A',
      subtitle: metrics.monthOnMonthChange !== null
        ? metrics.monthOnMonthChange > 0
          ? `Spending rose vs ${metrics.prevMonthLabel}. Review discretionary categories.`
          : metrics.monthOnMonthChange < 0
            ? `Spending dropped vs ${metrics.prevMonthLabel}. Great discipline!`
            : `No change in spending vs ${metrics.prevMonthLabel}.`
        : 'Not enough data to calculate month-on-month change.',
      icon: <TrendingUp className="w-5 h-5 text-red-400" />,
      valueClass: metrics.monthOnMonthChange !== null && metrics.monthOnMonthChange > 0 ? 'text-red-500' : 'text-green-500',
    },
    {
      title: 'NET SAVINGS THIS MONTH',
      value: `${symbol}${metrics.netSavings.toFixed(2)}`,
      subtitle: `Income ${symbol}${metrics.totalIncome.toFixed(2)} minus expenses ${symbol}${metrics.totalExpenses.toFixed(2)}`,
      icon: <Target className="w-5 h-5" style={{ color: theme === 'light' ? '#8B5CF6' : '#E879F9' }} />,
    },
    {
      title: 'MOST ACTIVE MONTH',
      value: metrics.mostActiveMonth,
      subtitle: 'The month with the highest combined income and expense activity.',
      icon: <Calendar className="w-5 h-5" style={{ color: theme === 'light' ? '#8B5CF6' : '#34D399' }} />,
    },
    {
      title: 'AVG MONTHLY INCOME',
      value: `${symbol}${metrics.avgMonthlyIncome.toFixed(2)}`,
      subtitle: 'Average income across all recorded months in your history.',
      icon: <DollarSign className="w-5 h-5" style={{ color: theme === 'light' ? '#8B5CF6' : '#C084FC' }} />,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {cardConfig.map((card, idx) => (
        <div key={idx} className="theme-card rounded-xl p-5 hover:border-[var(--color-fin-accent)]/40 transition duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold tracking-wider text-[var(--color-fin-muted)] uppercase">{card.title}</span>
              <div className="p-2 bg-[var(--color-fin-surface-2)] rounded-lg border border-[var(--color-fin-border)]">{card.icon}</div>
            </div>
            <h2 className={`text-2xl font-bold text-[var(--color-fin-text)] mb-1 tracking-tight uppercase ${card.valueClass || ''}`}>{card.value}</h2>
          </div>
          <p className="text-xs text-[var(--color-fin-muted)] leading-relaxed mt-2">{card.subtitle}</p>
        </div>
      ))}
    </div>
  );
}