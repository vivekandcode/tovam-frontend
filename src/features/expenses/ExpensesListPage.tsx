import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import { Plus, Search, Tag } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DataTablePagination,
  Input,
  Select,
  useToast,
} from '../../components/common';
import type { Expense, ExpensePeriod } from '../../types/expense';
import { formatCurrency } from '../settings/currency.utils';
import { useCurrency } from '../settings/useSettings';
import { getExpenseColumns } from './columns';
import { ExpenseFormModal } from './ExpenseFormModal';
import { ExpenseTypesModal } from './ExpenseTypesModal';
import {
  useDeleteExpense,
  useExpenses,
  useExpenseTypes,
} from './useExpenses';

const periodOptions: { label: string; value: ExpensePeriod }[] = [
  { label: 'This Month', value: 'month' },
  { label: 'Last Month', value: 'last_month' },
  { label: 'This Year', value: 'year' },
  { label: 'Today (Day)', value: 'day' },
  { label: 'All Time', value: 'all' },
];

export function ExpensesListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const pageSizeParam = Math.max(
    5,
    Number(searchParams.get('pageSize') ?? '10') || 10,
  );
  const periodParam = (searchParams.get('period') ?? 'month') as ExpensePeriod;
  const typeParam = searchParams.get('type') ?? 'all';

  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [typesModalOpen, setTypesModalOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const expensesQuery = useExpenses({
    period: periodParam,
    expenseTypeId: typeParam !== 'all' ? typeParam : undefined,
    search: searchQuery,
  });
  const expenseTypesQuery = useExpenseTypes();
  const deleteMutation = useDeleteExpense();
  const currency = useCurrency();

  const expenses = expensesQuery.data ?? [];
  const expenseTypes = expenseTypesQuery.data ?? [];

  const totalAmount = useMemo(
    () =>
      expenses.reduce(
        (sum, item) => sum + Number(item.convertedAmount ?? item.amount),
        0,
      ),
    [expenses],
  );

  const typeFilterOptions = useMemo(
    () => [
      { label: 'All types', value: 'all' },
      ...expenseTypes.map((type) => ({ label: type.name, value: type.id })),
    ],
    [expenseTypes],
  );

  const pagination: PaginationState = {
    pageIndex: pageParam - 1,
    pageSize: pageSizeParam,
  };

  function updateQueryParams(updates: Record<string, string | number>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  }

  const columns = useMemo(
    () =>
      getExpenseColumns({
        currency,
        onEdit: (expense) => {
          setEditingExpense(expense);
          setFormModalOpen(true);
        },
        onDelete: (expense) => {
          setExpenseToDelete(expense);
        },
      }),
    [currency],
  );

  const table = useReactTable({
    data: expenses,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { pagination, sorting },
    onSortingChange: setSorting,
    onPaginationChange: (updater) => {
      const next =
        typeof updater === 'function' ? updater(pagination) : updater;
      updateQueryParams({
        page: next.pageIndex + 1,
        pageSize: next.pageSize,
      });
    },
  });

  async function handleConfirmDelete() {
    if (!expenseToDelete) return;
    try {
      await deleteMutation.mutateAsync(expenseToDelete.id);
      const currentRows = table.getRowModel().rows.length;
      if (currentRows === 1 && pageParam > 1) {
        updateQueryParams({ page: pageParam - 1 });
      }
      showToast('Expense deleted', 'success');
      setExpenseToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete expense',
        'error',
      );
    }
  }

  function handleOpenCreate() {
    setEditingExpense(null);
    setFormModalOpen(true);
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="mt-1 text-sm text-text-muted">
            Track your daily spending, categorize with custom types, or ask AI to
            log expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-border bg-surface-card px-4 py-2 text-right">
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              Period Total
            </p>
            <p className="text-lg font-bold tabular-nums text-text">
              {formatCurrency(totalAmount, currency)}
            </p>
          </div>
          <Button
            variant="secondary"
            leftIcon={<Tag size={16} />}
            onClick={() => setTypesModalOpen(true)}
          >
            Manage Types
          </Button>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <Search
            size={16}
            className="pointer-events-none absolute top-3.5 left-3.5 text-text-muted"
            aria-hidden="true"
          />
          <Input
            placeholder="Search expenses by description or type..."
            aria-label="Search expenses"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              if (pageParam !== 1) updateQueryParams({ page: 1 });
            }}
            className="pl-10"
          />
        </div>
        <Select
          aria-label="Filter by period"
          options={periodOptions}
          value={periodParam}
          onChange={(value) => updateQueryParams({ period: value, page: 1 })}
        />
        <Select
          aria-label="Filter by expense type"
          options={typeFilterOptions}
          value={typeParam}
          onChange={(value) => updateQueryParams({ type: value, page: 1 })}
          isSearchable
        />
      </div>

      <DataTable
        table={table}
        isLoading={expensesQuery.isLoading}
        errorMessage={
          expensesQuery.isError
            ? expensesQuery.error instanceof Error
              ? expensesQuery.error.message
              : 'Could not load expenses'
            : undefined
        }
        onRetry={() => void expensesQuery.refetch()}
        emptyTitle="No expenses found"
        emptyDescription="Click the + button at the bottom right to record an expense, or adjust your period filter."
        emptyAction={
          <Button
            size="sm"
            leftIcon={<Plus size={16} />}
            onClick={handleOpenCreate}
          >
            Add Expense
          </Button>
        }
      />

        {expenses.length > 0 && <DataTablePagination table={table} />}
      </section>

      {/* Floating + button at bottom right */}
      <Button
        type="button"
        onClick={handleOpenCreate}
        aria-label="Add new expense"
        className="fixed right-6 bottom-6 z-40 h-14 w-14 rounded-full p-0 shadow-xl"
      >
        <Plus size={24} />
      </Button>

      <ExpenseFormModal
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingExpense(null);
        }}
        expense={editingExpense}
        expenseTypes={expenseTypes}
        currency={currency}
        onOpenManageTypes={() => setTypesModalOpen(true)}
      />

      <ExpenseTypesModal
        open={typesModalOpen}
        onClose={() => setTypesModalOpen(false)}
        expenseTypes={expenseTypes}
      />

      <ConfirmDialog
        open={Boolean(expenseToDelete)}
        title="Delete expense"
        message={
          expenseToDelete
            ? `Delete "${expenseToDelete.description}" (${formatCurrency(expenseToDelete.amount, expenseToDelete.currency || currency)})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setExpenseToDelete(null)}
      />
    </div>
  );
}
