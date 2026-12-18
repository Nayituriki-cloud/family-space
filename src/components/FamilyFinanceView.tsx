import { useState, type FormEvent } from 'react';
import { Download, Lock, Plus, ShieldCheck } from 'lucide-react';
import type { FamilyMember, FamilySpaceData, FinanceTransaction } from '../types/family';
import { formatCurrency, formatDateByPreference, getRolePermissions } from '../utils/i18n';

interface FamilyFinanceViewProps {
  family: FamilySpaceData;
  currentMember: FamilyMember;
  onUpdateFamily: (updated: FamilySpaceData) => void;
}

export function FamilyFinanceView({
  family,
  currentMember,
  onUpdateFamily,
}: FamilyFinanceViewProps) {
  const perms = getRolePermissions(currentMember.role, family.childProtectionEnabled);

  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<FinanceTransaction['type']>('expense');
  const [txCategory, setTxCategory] = useState(
    family.budgetCategories[0]?.name ?? 'Housing & Utilities',
  );
  const [txDate, setTxDate] = useState('2026-12-17');
  const [txPrivate, setTxPrivate] = useState(false);

  // Privacy enforcement: Young members / invited relatives cannot view family financial ledgers
  if (!perms.canViewFullFinances) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Family Finance & Goals
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Financial permissions protect private household ledgers and individual transactions.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-4">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 text-sm font-semibold">
            <ShieldCheck className="w-5 h-5" />
            Protected Financial View ({currentMember.name})
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Detailed household expenses, bills, and private member transactions are restricted to parents,
            guardians, adult members, and authorized financial advisors. You can still view shared family
            goals below.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {family.savingsGoals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              return (
                <div
                  key={goal.id}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {goal.title}
                  </p>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-700" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="font-mono-num text-xs text-slate-500">
                    {pct}% toward target · {formatDateByPreference(goal.deadline, family.dateFormat)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Private individual transactions are visible ONLY to their creator
  const visibleTransactions = family.transactions.filter(
    (tx) => !tx.isPrivate || tx.memberId === currentMember.id,
  );

  const totalAllocated = family.budgetCategories.reduce((s, c) => s + c.allocated, 0);
  const totalSpent = family.budgetCategories.reduce((s, c) => s + c.spent, 0);
  const totalContributions = visibleTransactions
    .filter((t) => t.type === 'contribution')
    .reduce((s, t) => s + t.amount, 0);

  const handleAddTransaction = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(txAmount);
    if (!txTitle.trim() || !numeric || numeric <= 0 || !perms.canEditFinances) return;

    const newTx: FinanceTransaction = {
      id: `tx-${Date.now()}`,
      title: txTitle.trim(),
      amount: numeric,
      type: txType,
      category: txCategory,
      date: txDate,
      memberId: currentMember.id,
      isPrivate: txPrivate,
      status: txType === 'bill' ? 'Pending' : 'Paid',
    };

    const nextCategories = family.budgetCategories.map((cat) => {
      if (cat.name === txCategory && txType !== 'contribution') {
        return { ...cat, spent: cat.spent + numeric };
      }
      return cat;
    });

    onUpdateFamily({
      ...family,
      transactions: [newTx, ...family.transactions],
      budgetCategories: nextCategories,
    });
    setTxTitle('');
    setTxAmount('');
    setTxPrivate(false);
  };

  const handleMarkBillPaid = (txId: string) => {
    if (!perms.canEditFinances) return;
    onUpdateFamily({
      ...family,
      transactions: family.transactions.map((t) =>
        t.id === txId ? { ...t, status: t.status === 'Paid' ? 'Pending' : 'Paid' } : t,
      ),
    });
  };

  const handleExportCsv = () => {
    const header = ['Date', 'Title', 'Category', 'Type', 'Amount', 'Status', 'Privacy'].join(',');
    const rows = visibleTransactions.map((t) =>
      [
        t.date,
        `"${t.title.replace(/"/g, '""')}"`,
        `"${t.category}"`,
        t.type,
        t.amount,
        t.status,
        t.isPrivate ? 'Private' : 'Shared',
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${family.name.toLowerCase().replace(/\s+/g, '-')}-financial-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Family Financial Management
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Shared household budget, bills, education & housing expenses, and emergency savings in{' '}
            {family.currency}.
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Financial Report (CSV)
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Budget</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(totalAllocated, family.currency)}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Recorded Spend</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(totalSpent, family.currency)}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Family Contributions
          </p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
            +{formatCurrency(totalContributions, family.currency)}
          </p>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8: Budget Bars + Ledger */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Budget Allocations by Category
            </h2>
            <div className="space-y-4">
              {family.budgetCategories.map((cat) => {
                const pct = Math.min(100, Math.round((cat.spent / (cat.allocated || 1)) * 100));
                const over = cat.spent > cat.allocated;
                return (
                  <div key={cat.id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {cat.name}
                      </span>
                      <span className="font-mono-num text-xs text-slate-600 dark:text-slate-400">
                        {formatCurrency(cat.spent, family.currency)} /{' '}
                        {formatCurrency(cat.allocated, family.currency)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          over ? 'bg-red-600' : 'bg-emerald-700 dark:bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Household Ledger & Bills
              </h2>
              <span className="text-xs text-slate-500">
                Private member transactions hidden unless authorized
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {visibleTransactions.map((tx) => {
                    const payer = family.members.find((m) => m.id === tx.memberId);
                    return (
                      <tr key={tx.id}>
                        <td className="py-3 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {tx.title}
                            </span>
                            {tx.isPrivate && (
                              <span title="Private to you" className="inline-flex">
                                <Lock className="w-3.5 h-3.5 text-slate-400" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{payer?.name ?? 'Member'}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400">
                          {tx.category}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs text-slate-500">
                          {formatDateByPreference(tx.date, family.dateFormat)}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleMarkBillPaid(tx.id)}
                            disabled={!perms.canEditFinances}
                            className={`text-xs font-medium cursor-pointer ${
                              tx.status === 'Paid'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : tx.status === 'Overdue'
                                  ? 'text-red-600'
                                  : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {tx.status}
                          </button>
                        </td>
                        <td className="py-3 px-6 text-right font-mono-num font-semibold">
                          {tx.type === 'contribution' ? '+' : '-'}
                          {formatCurrency(tx.amount, family.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 4: Log Expense/Bill + Savings Goals */}
        <div className="lg:col-span-4 space-y-6">
          {perms.canEditFinances && (
            <form
              onSubmit={handleAddTransaction}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Record Transaction or Bill
              </h2>
              <input
                required
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                placeholder="Description (e.g., School books)"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder={`Amount (${family.currency})`}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
                />
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as FinanceTransaction['type'])}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="expense">Expense</option>
                  <option value="bill">Bill Reminder</option>
                  <option value="contribution">Contribution</option>
                </select>
              </div>
              <select
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {family.budgetCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-num"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={txPrivate}
                  onChange={(e) => setTxPrivate(e.target.checked)}
                />
                Keep personal transaction private (visible only to me)
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
              >
                Save Entry
              </button>
            </form>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Emergency & Savings Goals
            </h2>
            {family.savingsGoals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span>{goal.title}</span>
                    <span className="font-mono-num">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-700" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="font-mono-num text-xs text-slate-500">
                    {formatCurrency(goal.currentAmount, family.currency)} /{' '}
                    {formatCurrency(goal.targetAmount, family.currency)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
