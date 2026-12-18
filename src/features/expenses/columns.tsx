import type { Column, ColumnDef } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from 'lucide-react';
import { Button } from '../../components/common';
import type { Expense } from '../../types/expense';
import { formatCurrency } from '../settings/currency.utils';

interface GetExpenseColumnsOptions {
  currency: string;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

function formatExpenseDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return dateStr;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatAddedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatAmount(amount: number): string {
  return Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function SortableHeader({
  column,
  label,
}: {
  column: Column<Expense, unknown>;
  label: string;
}) {
  const sorted = column.getIsSorted();
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(sorted === 'asc')}
      className="inline-flex items-center gap-1.5 font-medium uppercase tracking-wider text-text-muted transition hover:text-text"
    >
      <span>{label}</span>
      {sorted === 'asc' ? (
        <ArrowUp size={13} />
      ) : sorted === 'desc' ? (
        <ArrowDown size={13} />
      ) : (
        <ArrowUpDown size={13} className="opacity-50" />
      )}
    </button>
  );
}

export function getExpenseColumns({
  currency,
  onEdit,
  onDelete,
}: GetExpenseColumnsOptions): ColumnDef<Expense>[] {
  return [
    {
      accessorKey: 'expenseDate',
      header: ({ column }) => (
        <SortableHeader column={column} label="Expense Date" />
      ),
      cell: ({ row }) => (
        <span className="whitespace-nowrap font-medium text-text">
          {formatExpenseDate(row.original.expenseDate)}
        </span>
      ),
    },
    {
      accessorKey: 'description',
      header: ({ column }) => (
        <SortableHeader column={column} label="Description" />
      ),
      cell: ({ row }) => (
        <div className="max-w-md min-w-0">
          <p className="truncate font-medium text-text" title={row.original.description}>
            {row.original.description}
          </p>
        </div>
      ),
    },
    {
      id: 'type',
      accessorFn: (row) => row.expenseType?.name ?? row.typeName ?? '',
      header: ({ column }) => <SortableHeader column={column} label="Type" />,
      cell: ({ row }) => {
        const label = row.original.expenseType?.name ?? row.original.typeName;
        return (
          <span className="inline-flex items-center rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-xs font-medium text-text-secondary">
            {label}
          </span>
        );
      },
    },
    {
      id: 'amount',
      accessorFn: (row) => Number(row.convertedAmount ?? row.amount ?? 0),
      header: ({ column }) => <SortableHeader column={column} label="Amount" />,
      cell: ({ row }) => {
        const itemCurrency = row.original.currency || currency;
        const showConverted =
          itemCurrency !== currency &&
          row.original.convertedAmount !== undefined;
        return (
          <div className="whitespace-nowrap tabular-nums">
            <span className="font-semibold text-text">
              {formatCurrency(row.original.amount, itemCurrency)}
            </span>
            {showConverted && (
              <p className="text-[11px] text-text-muted">
                ≈ {formatCurrency(row.original.convertedAmount!, currency)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <SortableHeader column={column} label="Date Added" />
      ),
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {formatAddedDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(row.original)}
            aria-label={`Edit ${row.original.description}`}
          >
            <Pencil size={15} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(row.original)}
            aria-label={`Delete ${row.original.description}`}
            className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-400"
          >
            <Trash2 size={15} />
          </Button>
        </div>
      ),
    },
  ];
}
