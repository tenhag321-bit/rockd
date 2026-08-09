import { useState, useEffect, useMemo, useContext } from 'react';
import { DataContext } from '../context/DataContext';
import { useModal } from '../context/ModalContext';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/useAuth';

export default function Goals() {
  const { transactions, currency } = useContext(DataContext);
  const { showModal } = useModal();
  const { user } = useAuth();

  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState({ name: '', target: '', deadline: '' });
  const [showForm, setShowForm] = useState(false);
  const [allocationGoalId, setAllocationGoalId] = useState(null);
  const [allocationAmount, setAllocationAmount] = useState('');

  useEffect(() => {
    async function fetchGoals() {
      if (!user) {
        setGoals([]);
        return;
      }
      const { data, error } = await supabase.from('goals').select('*').eq('user_id', user.id);
      if (data && !error) setGoals(data);
    }
    fetchGoals();
  }, [user]);

  const totalSavings = useMemo(
    () => transactions?.reduce((acc, t) => acc + Number(t.Amount), 0) || 0,
    [transactions],
  );

  const totalAllocated = useMemo(
    () => goals.reduce((acc, g) => acc + (Number(g.saved_amount) || 0), 0),
    [goals],
  );

  const unallocatedSavings = useMemo(
    () => Math.max(0, totalSavings - totalAllocated),
    [totalSavings, totalAllocated],
  );

  const avgMonthlySavings = useMemo(() => {
    if (!transactions || transactions.length === 0) return 0;
    const months = {};
    transactions.forEach((t) => {
      const dateStr = t.Date || t.date || '';
      const parts = dateStr.split('/');
      if (parts.length !== 3) return;
      const [, month, year] = parts;
      const key = `${year}-${month}`;
      months[key] = (months[key] || 0) + Number(t.Amount);
    });
    const values = Object.values(months);
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }, [transactions]);

  const handleAddGoal = async (e) => {
    e.preventDefault();
    if (!form.name || !form.target || !form.deadline || !user) return;

    const newGoal = {
      name: form.name,
      target: Number(form.target),
      deadline: form.deadline,
      saved_amount: 0,
    };

    const { data, error } = await supabase
      .from('goals')
      .insert({ user_id: user.id, ...newGoal })
      .select()
      .single();

    if (data && !error) {
      setGoals([...goals, data]);
      setForm({ name: '', target: '', deadline: '' });
      setShowForm(false);
    }
  };

  const handleDelete = (id) => {
    showModal({
      type: 'confirm',
      message: 'Are you sure you want to delete this goal? Any allocated funds will be returned to your unallocated savings.',
      onConfirm: async () => {
        setGoals(goals.filter((g) => g.id !== id));
        if (user) {
          await supabase.from('goals').delete().eq('id', id);
        }
      },
    });
  };

  const handleAllocate = async (goalId, isWithdrawal = false) => {
    const amount = Number(allocationAmount);
    if (!amount || amount <= 0) return;

    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;

    const currentSaved = Number(goal.saved_amount) || 0;

    if (isWithdrawal && amount > currentSaved) {
      showModal({ type: 'alert', message: 'Cannot withdraw more than the currently saved amount.' });
      return;
    }

    if (!isWithdrawal && amount > unallocatedSavings) {
      showModal({ type: 'alert', message: 'Cannot allocate more than your available unallocated savings.' });
      return;
    }

    const newSavedAmount = isWithdrawal ? currentSaved - amount : currentSaved + amount;

    const updatedGoals = goals.map((g) => (g.id === goalId ? { ...g, saved_amount: newSavedAmount } : g));
    setGoals(updatedGoals);
    setAllocationGoalId(null);
    setAllocationAmount('');

    if (user) {
      await supabase.from('goals').update({ saved_amount: newSavedAmount }).eq('id', goalId);
    }
  };

  const getProgress = (saved, target) => {
    if (saved <= 0 || !target) return 0;
    return Math.min((saved / target) * 100, 100);
  };

  const getMonthsLeft = (deadline) => {
    const now = new Date();
    const end = new Date(deadline);
    const months = (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth());
    return Math.max(0, months);
  };

  const getMonthlyNeeded = (saved, target, deadline) => {
    const months = getMonthsLeft(deadline);
    if (months === 0) return Math.max(0, target - saved);
    return Math.max(0, (target - saved) / months);
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-widest text-[var(--color-fin-text)]">
            Savings Goals
          </h1>
          <p className="text-sm text-[var(--color-fin-muted)] mt-1">Track your financial targets</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="retro-btn rounded-xl px-5 py-2.5 text-sm font-black uppercase"
        >
          {showForm ? 'Cancel' : '+ New Goal'}
        </button>
      </div>

      {showForm && (
        <div className="theme-card w-full rounded-[24px] border p-6">
          <h2 className="text-[var(--color-fin-accent)] font-black uppercase tracking-widest text-lg mb-6">New Goal</h2>
          <form onSubmit={handleAddGoal} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-[var(--color-fin-muted)]">Goal Name</label>
              <input
                type="text"
                placeholder="e.g. New Laptop"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="retro-input w-full p-4 rounded-xl"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-[var(--color-fin-muted)]">
                Target Amount ({currency.symbol})
              </label>
              <input
                type="number"
                min="1"
                placeholder="e.g. 50000"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                className="retro-input w-full p-4 rounded-xl"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-[var(--color-fin-muted)]">Target Date</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="retro-input w-full p-4 rounded-xl"
                required
              />
            </div>
            <div className="md:col-span-3">
              <button type="submit" className="retro-btn rounded-xl px-7 py-3 font-black uppercase">
                Add Goal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SAVINGS BANNER — fixed: Unallocated now shows unallocatedSavings, not totalSavings */}
      <div className="theme-card w-full rounded-[24px] border border-[#00C49F]/30 bg-[#00C49F]/5 p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-fin-muted)]">Total Savings</p>
          <p className="text-3xl font-black text-[var(--color-fin-text)] mt-1">
            {currency.symbol}
            {totalSavings.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-fin-muted)]">
            Unallocated (Available)
          </p>
          <p className="text-3xl font-black text-[#00C49F] mt-1">
            {currency.symbol}
            {unallocatedSavings.toFixed(2)}
          </p>
        </div>
        <div className="md:text-right">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-fin-muted)]">Avg Monthly Savings</p>
          <p className={`text-xl font-black mt-1 ${avgMonthlySavings >= 0 ? 'text-[#00C49F]' : 'text-[#FF6B6B]'}`}>
            {currency.symbol}
            {Math.abs(avgMonthlySavings).toFixed(0)}
          </p>
        </div>
      </div>

      {goals.length === 0 ? (
        <div className="theme-card w-full rounded-[24px] border p-12 flex flex-col items-center text-center">
          <p className="text-4xl mb-4">🎯</p>
          <h2 className="text-[var(--color-fin-text)] font-black uppercase tracking-wider text-xl mb-2">No Goals Yet</h2>
          <p className="text-[var(--color-fin-muted)] text-sm">Click "+ New Goal" to set your first savings target.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const saved = Number(goal.saved_amount) || 0;
            const progress = getProgress(saved, goal.target);
            const monthsLeft = getMonthsLeft(goal.deadline);
            const monthlyNeeded = getMonthlyNeeded(saved, goal.target, goal.deadline);
            const isAchieved = saved >= goal.target;

            return (
              <div key={goal.id} className="theme-card w-full rounded-[24px] border p-6 space-y-4 hover:border-[var(--color-fin-accent)]/40 transition-all duration-300">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-[var(--color-fin-text)] font-black uppercase tracking-wider">{goal.name}</h3>
                    <p className="text-xs text-[var(--color-fin-muted)] mt-1">
                      Target: {currency.symbol}
                      {goal.target.toFixed(2)} · Due{' '}
                      {new Date(goal.deadline).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(goal.id)}
                    className="text-[var(--color-fin-muted)] hover:text-red-400 transition-colors text-xs uppercase font-bold"
                  >
                    Delete
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-[var(--color-fin-muted)]">
                    <span>{progress.toFixed(1)}% saved</span>
                    <span>
                      {currency.symbol}
                      {Math.min(saved, goal.target).toFixed(2)} / {currency.symbol}
                      {goal.target.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-[var(--color-fin-surface-2)]">
                    <div
                      className={`h-3 rounded-full transition-all duration-500 ${
                        isAchieved ? 'bg-[#00C49F]' : 'bg-[var(--color-fin-accent)]'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2">
                  {allocationGoalId === goal.id && (
                    <div className="flex gap-2 items-center">
                      <input
                        type="number"
                        placeholder="Amount"
                        value={allocationAmount}
                        onChange={(e) => setAllocationAmount(e.target.value)}
                        className="retro-input rounded-lg p-2 text-sm w-full"
                      />
                      <button
                        onClick={() => handleAllocate(goal.id, false)}
                        className="bg-[#00C49F] text-black px-3 py-2 rounded-lg text-xs font-bold uppercase"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => handleAllocate(goal.id, true)}
                        className="bg-[#FF6B6B] text-black px-3 py-2 rounded-lg text-xs font-bold uppercase"
                      >
                        Withdraw
                      </button>
                      <button
                        onClick={() => setAllocationGoalId(null)}
                        className="text-[var(--color-fin-muted)] px-2 text-xs uppercase font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  {allocationGoalId !== goal.id && (
                    <div className="flex justify-between items-end">
                      <div className="flex gap-3">
                        <div className="rounded-xl bg-[var(--color-fin-surface-2)] p-3">
                          <p className="text-xs text-[var(--color-fin-muted)] uppercase tracking-wider">Months Left</p>
                          <p className="text-[var(--color-fin-text)] font-black text-lg">{monthsLeft}</p>
                        </div>
                        <div className="rounded-xl bg-[var(--color-fin-surface-2)] p-3">
                          <p className="text-xs text-[var(--color-fin-muted)] uppercase tracking-wider">Need/Month</p>
                          <p className="text-[var(--color-fin-accent)] font-black text-lg">
                            {currency.symbol}
                            {monthlyNeeded.toFixed(0)}
                          </p>
                        </div>
                      </div>

                      {!isAchieved && (
                        <button
                          onClick={() => {
                            setAllocationGoalId(goal.id);
                            setAllocationAmount('');
                          }}
                          className="rounded-lg border border-[var(--color-fin-border)] hover:border-[var(--color-fin-accent)] hover:text-[var(--color-fin-accent)] text-[var(--color-fin-muted)] px-4 py-2 text-xs font-bold uppercase transition-colors"
                        >
                          Manage Funds
                        </button>
                      )}

                      {isAchieved && (
                        <p className="text-[#00C49F] text-xs font-bold uppercase tracking-wider">🎉 Goal Achieved!</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}