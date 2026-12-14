import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { Expense } from '../../types/expense';
import { formatCurrency } from '../settings/currency.utils';

const CHART_COLORS = [
  '#c15d3e',
  '#4f7cac',
  '#5d9c59',
  '#d49a3a',
  '#8e6bbf',
  '#2f9e95',
  '#d16d8a',
  '#7b8794',
];

interface CategorySlice {
  name: string;
  value: number;
  count: number;
  color: string;
}

export interface ExpenseBreakdownChartProps {
  expenses: Expense[];
  currency: string;
}

export function ExpenseBreakdownChart({
  expenses,
  currency,
}: ExpenseBreakdownChartProps) {
  const { slices, total } = useMemo(() => {
    const grouped = new Map<string, { value: number; count: number }>();

    for (const expense of expenses) {
      const label = expense.expenseType?.name ?? expense.typeName ?? 'Uncategorized';
      const current = grouped.get(label) ?? { value: 0, count: 0 };
      grouped.set(label, {
        value: current.value + Number(expense.convertedAmount ?? expense.amount),
        count: current.count + 1,
      });
    }

    const sorted = Array.from(grouped.entries())
      .map(([name, stats]) => ({
        name,
        value: Number(stats.value.toFixed(2)),
        count: stats.count,
      }))
      .sort((a, b) => b.value - a.value);

    const totalAmount = sorted.reduce((sum, item) => sum + item.value, 0);
    const colored: CategorySlice[] = sorted.map((item, index) => ({
      ...item,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }));

    return { slices: colored, total: totalAmount };
  }, [expenses]);

  if (slices.length === 0) {
    return null;
  }

  return (
    <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[200px_1fr]">
      <div className="h-48 w-full min-w-0 overflow-hidden">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={45}
              outerRadius={78}
              paddingAngle={2}
              stroke="none"
            >
              {slices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
              contentStyle={{
                backgroundColor: 'var(--theme-surface-card)',
                borderColor: 'var(--theme-border)',
                borderRadius: '0.75rem',
                color: 'var(--theme-text)',
                fontSize: '0.75rem',
              }}
              itemStyle={{ color: 'var(--theme-text)' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="min-w-0 space-y-2 text-sm">
        {slices.map((slice) => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <li
              key={slice.name}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1 hover:bg-surface-hover"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-text">
                  {slice.name}
                </span>
                <span className="shrink-0 text-xs text-text-muted">
                  ({slice.count})
                </span>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <span className="font-semibold text-text">
                  {formatCurrency(slice.value, currency)}
                </span>
                <span className="ml-1.5 text-xs text-text-muted">{pct}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
