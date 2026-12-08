import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Eye, XCircle } from 'lucide-react';
import { Button } from '../../components/common';
import type { ApiLog } from '../../types/apiLog';

function formatTimestamp(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export interface ApiLogColumnActions {
  onView: (log: ApiLog) => void;
}

export function getApiLogColumns({
  onView,
}: ApiLogColumnActions): ColumnDef<ApiLog>[] {
  return [
    {
      accessorKey: 'createdAt',
      header: 'Time',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {formatTimestamp(row.original.createdAt)}
        </span>
      ),
    },
    {
      accessorKey: 'provider',
      header: 'Provider',
      cell: ({ row }) => (
        <span className="inline-flex rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-xs font-medium text-text-secondary">
          {row.original.provider}
        </span>
      ),
    },
    {
      accessorKey: 'model',
      header: 'Model',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-text">
          {row.original.model || '—'}
        </span>
      ),
    },
    {
      id: 'endpoint',
      header: 'Request',
      cell: ({ row }) => {
        const log = row.original;
        return (
          <div className="max-w-xs min-w-0">
            <p className="truncate font-mono text-xs text-text-secondary">
              <span className="mr-1.5 font-semibold text-primary-soft">
                {log.method}
              </span>
              {log.endpoint}
            </p>
            {log.errorMessage && (
              <p className="mt-0.5 truncate text-xs text-rose-600 dark:text-rose-300">
                {log.errorMessage}
              </p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'isSuccess',
      header: 'Status',
      cell: ({ row }) => {
        const log = row.original;
        return log.isSuccess ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={12} aria-hidden="true" />
            {log.responseStatus ?? 'OK'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            <XCircle size={12} aria-hidden="true" />
            {log.responseStatus ?? 'Error'}
          </span>
        );
      },
    },
    {
      accessorKey: 'durationMs',
      header: 'Duration',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {row.original.durationMs !== null ? `${row.original.durationMs} ms` : '—'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onView(row.original)}
            aria-label={`Inspect log ${row.original.id}`}
            leftIcon={<Eye size={14} />}
          >
            Details
          </Button>
        </div>
      ),
    },
  ];
}

