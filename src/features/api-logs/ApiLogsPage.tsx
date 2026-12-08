import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  getCoreRowModel,
  useReactTable,
  type PaginationState,
} from '@tanstack/react-table';
import { RefreshCw } from 'lucide-react';
import {
  Button,
  DataTable,
  DataTablePagination,
  Select,
} from '../../components/common';
import { useConversations } from '../assistant/useAssistant';
import { useAiProviders } from '../llms/useLlms';
import { ApiLogDetailModal } from './ApiLogDetailModal';
import { getApiLogColumns } from './columns';
import { useApiLogs } from './useApiLogs';

const statusOptions = [
  { label: 'All statuses', value: 'all' },
  { label: 'Success only', value: 'true' },
  { label: 'Failed only', value: 'false' },
];

export function ApiLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const limitParam = Math.min(
    100,
    Math.max(5, Number(searchParams.get('pageSize') ?? '20') || 20),
  );
  const providerFilter = searchParams.get('provider') ?? 'all';
  const statusFilter = searchParams.get('isSuccess') ?? 'all';
  const conversationFilter = searchParams.get('conversationId') ?? 'all';

  const providersQuery = useAiProviders();
  const conversationsQuery = useConversations();

  const logsQuery = useApiLogs({
    provider: providerFilter !== 'all' ? providerFilter : undefined,
    isSuccess:
      statusFilter === 'true'
        ? true
        : statusFilter === 'false'
          ? false
          : undefined,
    conversationId:
      conversationFilter !== 'all' ? conversationFilter : undefined,
    page: pageParam,
    limit: limitParam,
  });

  const providerOptions = useMemo(
    () => [
      { label: 'All providers', value: 'all' },
      ...(providersQuery.data ?? []).map((p) => ({
        label: p.name,
        value: p.provider,
      })),
    ],
    [providersQuery.data],
  );

  const conversationOptions = useMemo(
    () => [
      { label: 'All conversations', value: 'all' },
      ...(conversationsQuery.data ?? []).map((c) => ({
        label: c.title,
        value: c.id,
      })),
    ],
    [conversationsQuery.data],
  );

  function updateQueryParams(updates: Record<string, string | number>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (value === 'all' || value === '') {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }
    setSearchParams(next, { replace: true });
  }

  const columns = useMemo(
    () =>
      getApiLogColumns({
        onView: (log) => setSelectedLogId(log.id),
      }),
    [],
  );

  const pagination: PaginationState = {
    pageIndex: pageParam - 1,
    pageSize: limitParam,
  };

  const table = useReactTable({
    data: logsQuery.data?.items ?? [],
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: logsQuery.data?.total ?? 0,
    state: { pagination },
    onPaginationChange: (updater) => {
      const nextState =
        typeof updater === 'function' ? updater(pagination) : updater;
      updateQueryParams({
        page: nextState.pageIndex + 1,
        pageSize: nextState.pageSize,
      });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">API Logs</h1>
          <p className="mt-1 text-sm text-text-muted">
            Inspect outbound AI provider requests, latency, and responses for your workspace.
          </p>
        </div>
        <Button
          variant="secondary"
          leftIcon={<RefreshCw size={15} />}
          loading={logsQuery.isFetching}
          onClick={() => void logsQuery.refetch()}
        >
          Refresh
        </Button>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Select
            aria-label="Filter by provider"
            options={providerOptions}
            value={providerFilter}
            onChange={(event) =>
              updateQueryParams({ provider: event.target.value, page: 1 })
            }
          />
          <Select
            aria-label="Filter by status"
            options={statusOptions}
            value={statusFilter}
            onChange={(event) =>
              updateQueryParams({ isSuccess: event.target.value, page: 1 })
            }
          />
          <Select
            aria-label="Filter by conversation"
            options={conversationOptions}
            value={conversationFilter}
            onChange={(event) =>
              updateQueryParams({ conversationId: event.target.value, page: 1 })
            }
          />
        </div>

        <DataTable
          table={table}
          isLoading={logsQuery.isLoading}
          errorMessage={
            logsQuery.isError
              ? `Could not load API logs: ${logsQuery.error.message}`
              : undefined
          }
          onRetry={() => void logsQuery.refetch()}
          emptyTitle="No API logs found"
          emptyDescription="Outbound AI requests will appear here once you chat with your assistant."
        />

        {!logsQuery.isLoading &&
          !logsQuery.isError &&
          (logsQuery.data?.total ?? 0) > 0 && (
            <DataTablePagination table={table} pageSizes={[10, 20, 50, 100]} />
          )}
      </section>

      <ApiLogDetailModal
        logId={selectedLogId}
        onClose={() => setSelectedLogId(null)}
      />
    </div>
  );
}

