import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  ListTodo,
  Plus,
  Wallet,
} from 'lucide-react';
import { Button, EmptyState, ErrorState, Spinner } from '../../components/common';
import { ExpenseBreakdownChart } from '../expenses/ExpenseBreakdownChart';
import { useExpenses } from '../expenses/useExpenses';
import { formatCurrency } from '../settings/currency.utils';
import { useCurrency } from '../settings/useSettings';
import { useTasks } from '../tasks/useTasks';

export function DashboardPage() {
  const tasksQuery = useTasks();
  const tasks = tasksQuery.data ?? [];
  const monthExpensesQuery = useExpenses({ period: 'month' });
  const monthExpenses = monthExpensesQuery.data ?? [];
  const currency = useCurrency();

  const completed = tasks.filter((task) => task.status === 'done').length;
  const inProgress = tasks.filter((task) => task.status === 'in_progress').length;
  const pending = tasks.length - completed;
  const upcomingTasks = tasks.filter((task) => task.status !== 'done').slice(0, 5);
  const monthExpenseTotal = monthExpenses.reduce(
    (sum, item) => sum + Number(item.convertedAmount ?? item.amount),
    0,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Workspace Overview
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Track what is on your plate and jump into your assistant.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/assistant">
            <Button variant="secondary" leftIcon={<Bot size={16} />}>
              Ask Assistant
            </Button>
          </Link>
          <Link to="/tasks/new">
            <Button leftIcon={<Plus size={16} />}>New task</Button>
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={<ListTodo size={18} />} label="Total tasks" value={tasks.length} />
        <StatCard icon={<Activity size={18} />} label="Pending" value={pending} />
        <StatCard icon={<Clock size={18} />} label="In progress" value={inProgress} />
        <StatCard icon={<CheckCircle2 size={18} />} label="Completed" value={completed} />
        <StatCard
          icon={<Wallet size={18} />}
          label="This month expenses"
          value={formatCurrency(monthExpenseTotal, currency)}
          helper={`${monthExpenses.length} ${monthExpenses.length === 1 ? 'expense' : 'expenses'}`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-border bg-surface-card p-4 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Up next</h2>
            <p className="mt-0.5 text-sm text-text-muted">
              Open tasks prioritized for your day.
            </p>
          </div>
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-soft transition hover:text-primary-subtle"
          >
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {tasksQuery.isLoading && <Spinner label="Loading tasks..." />}
        {tasksQuery.isError && (
          <ErrorState
            message={`Could not load tasks: ${tasksQuery.error.message}`}
            onRetry={() => void tasksQuery.refetch()}
          />
        )}
        {!tasksQuery.isLoading && !tasksQuery.isError && upcomingTasks.length === 0 && (
          <EmptyState
            icon={<CheckCircle2 size={24} />}
            title="You are all caught up"
            description="Add a new task whenever something comes up."
            action={
              <Link to="/tasks/new">
                <Button size="sm" leftIcon={<Plus size={15} />}>
                  Add task
                </Button>
              </Link>
            }
          />
        )}

        {!tasksQuery.isLoading && !tasksQuery.isError && upcomingTasks.length > 0 && (
          <ul className="divide-y divide-border">
            {upcomingTasks.map((task) => (
              <li key={task.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-text">
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="mt-0.5 truncate text-xs text-text-muted">
                      {task.description}
                    </p>
                  )}
                </div>
                <Link
                  to={`/tasks/${task.id}/edit`}
                  className="shrink-0 text-xs font-medium text-primary-soft hover:text-primary-subtle"
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        )}
        </section>

        <section className="min-w-0 rounded-2xl border border-border bg-surface-card p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold">This month expenses</h2>
              <p className="mt-0.5 text-sm text-text-muted">
                Spending breakdown by expense type ({formatCurrency(monthExpenseTotal, currency)}).
              </p>
            </div>
            <Link
              to="/expenses"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-soft transition hover:text-primary-subtle"
            >
              View all <ArrowRight size={15} />
            </Link>
          </div>

          {monthExpensesQuery.isLoading && <Spinner label="Loading expenses..." />}
          {monthExpensesQuery.isError && (
            <ErrorState
              message={`Could not load expenses: ${monthExpensesQuery.error.message}`}
              onRetry={() => void monthExpensesQuery.refetch()}
            />
          )}
          {!monthExpensesQuery.isLoading &&
            !monthExpensesQuery.isError &&
            monthExpenses.length === 0 && (
              <EmptyState
                icon={<Wallet size={24} />}
                title="No expenses this month"
                description="Record your first expense to see the category breakdown."
                action={
                  <Link to="/expenses">
                    <Button size="sm" leftIcon={<Plus size={15} />}>
                      Go to Expenses
                    </Button>
                  </Link>
                }
              />
            )}
          {!monthExpensesQuery.isLoading &&
            !monthExpensesQuery.isError &&
            monthExpenses.length > 0 && (
              <ExpenseBreakdownChart
                expenses={monthExpenses}
                currency={currency}
              />
            )}
        </section>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  helper?: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface-card p-4">
      <div className="mb-3 flex items-center gap-2 text-text-muted">
        {icon}
        <span className="truncate text-sm">{label}</span>
      </div>
      <p className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{value}</p>
      {helper && (
        <p className="mt-1 text-xs font-medium text-text-muted tabular-nums">
          {helper}
        </p>
      )}
    </div>
  );
}

