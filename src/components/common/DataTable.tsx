import type { ReactNode } from 'react';
import {
  flexRender,
  type Table as TanStackTable,
} from '@tanstack/react-table';
import { EmptyState, ErrorState, Spinner } from './States';

export interface DataTableProps<TData> {
  table: TanStackTable<TData>;
  isLoading?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onRowClick?: (row: TData) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
}

export function DataTable<TData>({
  table,
  isLoading = false,
  errorMessage,
  onRetry,
  onRowClick,
  emptyTitle = 'No items found',
  emptyDescription,
  emptyAction,
}: DataTableProps<TData>) {
  if (isLoading) {
    return <Spinner label="Loading data..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }

  const rows = table.getRowModel().rows;

  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-border bg-surface-hover text-xs uppercase tracking-wider text-text-muted">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} className="px-4 py-3 font-medium">
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={
                onRowClick
                  ? (event) => {
                      const target = event.target as HTMLElement | null;
                      if (
                        target?.closest(
                          'button, a, input, select, textarea, label, [role="button"]',
                        )
                      ) {
                        return;
                      }
                      onRowClick(row.original);
                    }
                  : undefined
              }
              className={`transition hover:bg-surface-hover ${
                onRowClick ? 'cursor-pointer' : ''
              }`}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-3.5 align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

