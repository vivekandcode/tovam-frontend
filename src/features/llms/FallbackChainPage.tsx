import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cpu,
  Eye,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DataTablePagination,
  Input,
  Select,
  useToast,
} from '../../components/common';
import type { AiProvider, LlmConfig } from '../../types/llm';
import { LlmDetailModal } from './LlmDetailModal';
import { QuotaProgressCircle } from './QuotaProgressCircle';
import { getPrimaryRemainingPercentage } from './quota.utils';
import {
  useActivateLlm,
  useAiProviders,
  useDeleteLlm,
  useLlms,
  useRefreshLlmQuota,
  useReorderLlms,
  useUpdateLlm,
} from './useLlms';

const providerLabel: Record<AiProvider, string> = {
  gemini: 'Google Gemini',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  ollama_cloud: 'Ollama Cloud',
  ollama_local: 'Ollama Local',
};

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Never';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
}

export function FallbackChainPage() {
  const { showToast } = useToast();

  const [providerFilter, setProviderFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });
  const [selectedLlmForDetail, setSelectedLlmForDetail] =
    useState<LlmConfig | null>(null);
  const [llmToDelete, setLlmToDelete] = useState<LlmConfig | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);

  const llmsQuery = useLlms();
  const providersQuery = useAiProviders();
  const activateMutation = useActivateLlm();
  const updateMutation = useUpdateLlm();
  const reorderMutation = useReorderLlms();
  const refreshQuotaMutation = useRefreshLlmQuota();
  const deleteMutation = useDeleteLlm();

  // Sort strictly by fallback priority ascending for the Fallback Chain view
  const orderedAllModels = useMemo(() => {
    const items = llmsQuery.data ?? [];
    return items.slice().sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  }, [llmsQuery.data]);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedAllModels.filter((m) => {
      if (providerFilter !== 'all' && m.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        m.model.toLowerCase().includes(q) ||
        (m.displayName ?? '').toLowerCase().includes(q) ||
        (m.providerLabel ?? '').toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
      );
    });
  }, [orderedAllModels, providerFilter, searchQuery]);

  const providerFilterOptions = useMemo(
    () => [
      { label: 'All providers', value: 'all' },
      ...(providersQuery.data ?? []).map((p) => ({
        label: p.name,
        value: p.provider,
      })),
    ],
    [providersQuery.data],
  );

  async function handleMove(model: LlmConfig, direction: 'up' | 'down') {
    const currentIdx = orderedAllModels.findIndex((m) => m.id === model.id);
    const swapIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
    if (currentIdx < 0 || swapIdx < 0 || swapIdx >= orderedAllModels.length) {
      return;
    }

    const nextOrder = [...orderedAllModels];
    const [moved] = nextOrder.splice(currentIdx, 1);
    nextOrder.splice(swapIdx, 0, moved);

    try {
      await reorderMutation.mutateAsync(nextOrder.map((m) => m.id));
      showToast('Updated fallback chain order', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not reorder fallback chain',
        'error',
      );
    }
  }

  const columns = useMemo<ColumnDef<LlmConfig>[]>(
    () => [
      {
        id: 'priority',
        header: 'Order',
        cell: ({ row }) => {
          const llm = row.original;
          const globalIdx = orderedAllModels.findIndex((m) => m.id === llm.id);
          return (
            <div className="flex items-center gap-1">
              <span className="w-7 text-xs font-semibold text-text-secondary">
                #{globalIdx + 1}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={reorderMutation.isPending || globalIdx <= 0}
                onClick={() => void handleMove(llm, 'up')}
                aria-label={`Move ${llm.model} up`}
                className="!p-1"
              >
                <ArrowUp size={13} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={
                  reorderMutation.isPending ||
                  globalIdx < 0 ||
                  globalIdx >= orderedAllModels.length - 1
                }
                onClick={() => void handleMove(llm, 'down')}
                aria-label={`Move ${llm.model} down`}
                className="!p-1"
              >
                <ArrowDown size={13} />
              </Button>
            </div>
          );
        },
      },
      {
        id: 'model',
        header: 'LLM Model',
        cell: ({ row }) => {
          const llm = row.original;
          return (
            <div className="min-w-0">
              <p className="font-medium text-text">
                {llm.displayName || llm.model}
              </p>
              {llm.displayName && (
                <p className="mt-0.5 font-mono text-xs text-text-muted">
                  {llm.model}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: 'provider',
        header: 'Provider',
        cell: ({ row }) => {
          const llm = row.original;
          return (
            <div className="min-w-0">
              <span className="inline-flex rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-xs font-medium text-text-secondary">
                {providerLabel[llm.provider] ?? llm.provider}
              </span>
              {llm.providerLabel && (
                <p className="mt-0.5 text-[11px] text-text-muted">
                  {llm.providerLabel}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const llm = row.original;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {llm.isActive ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={12} /> Default
                </span>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={busyId === llm.id}
                  onClick={async () => {
                    setBusyId(llm.id);
                    try {
                      await activateMutation.mutateAsync(llm.id);
                      showToast(`Set "${llm.model}" as default`, 'success');
                    } catch (error) {
                      showToast(
                        error instanceof Error
                          ? error.message
                          : 'Could not activate model',
                        'error',
                      );
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  Set default
                </Button>
              )}

              <Button
                variant="ghost"
                size="sm"
                loading={busyId === llm.id}
                onClick={async () => {
                  setBusyId(llm.id);
                  try {
                    await updateMutation.mutateAsync({
                      id: llm.id,
                      input: { isEnabled: !llm.isEnabled },
                    });
                    showToast(
                      llm.isEnabled ? 'Model disabled' : 'Model enabled',
                      'success',
                    );
                  } catch (error) {
                    showToast(
                      error instanceof Error
                        ? error.message
                        : 'Could not update model',
                      'error',
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                className={
                  llm.isEnabled ? 'text-text-secondary' : 'text-text-muted line-through'
                }
              >
                {llm.isEnabled ? 'Enabled' : 'Disabled'}
              </Button>
            </div>
          );
        },
      },
      {
        id: 'quota',
        header: 'Quota',
        cell: ({ row }) => {
          const llm = row.original;
          const pct = getPrimaryRemainingPercentage(llm.quotaSnapshot);
          const canRefresh = llm.provider === 'openrouter';
          if (pct === null && !canRefresh) return null;

          return (
            <div className="flex items-center gap-2">
              <QuotaProgressCircle percentage={pct} size={32} strokeWidth={3.5} />
              {canRefresh && (
                <Button
                  variant="ghost"
                  size="sm"
                  loading={refreshingId === llm.id}
                  onClick={async () => {
                    setRefreshingId(llm.id);
                    try {
                      await refreshQuotaMutation.mutateAsync(llm.id);
                      showToast('Quota refreshed', 'success');
                    } catch (error) {
                      showToast(
                        error instanceof Error
                          ? error.message
                          : 'Could not refresh quota',
                        'error',
                      );
                    } finally {
                      setRefreshingId(null);
                    }
                  }}
                  aria-label={`Refresh quota for ${llm.model}`}
                  className="!p-1"
                >
                  <RefreshCw size={13} />
                </Button>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'lastUsedAt',
        header: 'Last used',
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-text-muted">
            {formatDate(row.original.lastUsedAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const llm = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedLlmForDetail(llm)}
                aria-label={`View details for ${llm.model}`}
              >
                <Eye size={15} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLlmToDelete(llm)}
                aria-label={`Remove ${llm.model}`}
                className="text-text-muted hover:bg-rose-500/10 hover:text-rose-500 dark:hover:text-rose-300"
              >
                <Trash2 size={15} />
              </Button>
            </div>
          );
        },
      },
    ],
    [
      activateMutation,
      busyId,
      orderedAllModels,
      refreshQuotaMutation,
      refreshingId,
      reorderMutation.isPending,
      showToast,
      updateMutation,
    ],
  );

  const table = useReactTable({
    data: filteredModels,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { pagination },
    onPaginationChange: setPagination,
  });

  async function handleConfirmDelete() {
    if (!llmToDelete) return;
    try {
      await deleteMutation.mutateAsync(llmToDelete.id);
      showToast(`Removed "${llmToDelete.model}"`, 'success');
      setLlmToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not remove model',
        'error',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fallback Chain</h1>
          <p className="mt-1 text-sm text-text-muted">
            Reorder individual LLMs across all providers and manage active defaults.
          </p>
        </div>

        <Link to="/llm-providers">
          <Button variant="secondary" leftIcon={<Cpu size={16} />}>
            Manage Providers
          </Button>
        </Link>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute top-3.5 left-3.5 text-text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search models"
              placeholder="Search by model or provider..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPagination((prev) => ({ ...prev, pageIndex: 0 }));
              }}
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Filter by provider"
            options={providerFilterOptions}
            value={providerFilter}
            onChange={(value) => {
              setProviderFilter(value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
          />
        </div>

        <DataTable
          table={table}
          isLoading={llmsQuery.isLoading}
          errorMessage={
            llmsQuery.isError
              ? `Could not load fallback chain: ${llmsQuery.error.message}`
              : undefined
          }
          onRetry={() => void llmsQuery.refetch()}
          emptyTitle="No LLMs in fallback chain"
          emptyDescription="Add an LLM provider and select models to build your fallback chain."
          emptyAction={
            <Link to="/llm-providers/new">
              <Button size="sm" leftIcon={<Cpu size={15} />}>
                Add Provider
              </Button>
            </Link>
          }
        />

        {!llmsQuery.isLoading &&
          !llmsQuery.isError &&
          filteredModels.length > 0 && <DataTablePagination table={table} />}
      </section>

      <LlmDetailModal
        llm={selectedLlmForDetail}
        onClose={() => setSelectedLlmForDetail(null)}
      />

      <ConfirmDialog
        open={Boolean(llmToDelete)}
        title="Remove model from fallback chain"
        message={
          llmToDelete
            ? `Remove "${llmToDelete.model}"? You can re-add it anytime from its provider settings.`
            : ''
        }
        confirmLabel="Remove"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setLlmToDelete(null)}
      />
    </div>
  );
}

