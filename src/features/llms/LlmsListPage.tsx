import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type PaginationState,
} from '@tanstack/react-table';
import { Plus, Search } from 'lucide-react';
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
import { getLlmColumns } from './columns';
import {
  useAiProviders,
  useDeleteLlm,
  useLlms,
  useRefreshLlmQuota,
  useReorderLlms,
  useUpdateLlm,
} from './useLlms';

export function LlmsListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const pageSizeParam = Math.max(5, Number(searchParams.get('pageSize') ?? '10') || 10);
  const providerFilter = (searchParams.get('provider') ?? 'all') as 'all' | AiProvider;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLlmForDetail, setSelectedLlmForDetail] = useState<LlmConfig | null>(null);
  const [llmToDelete, setLlmToDelete] = useState<LlmConfig | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [refreshingQuotaId, setRefreshingQuotaId] = useState<string | null>(null);

  const llmsQuery = useLlms();
  const providersQuery = useAiProviders();
  const updateMutation = useUpdateLlm();
  const refreshQuotaMutation = useRefreshLlmQuota();
  const reorderMutation = useReorderLlms();
  const deleteMutation = useDeleteLlm();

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

  const filteredLlms = useMemo(() => {
    const items = llmsQuery.data ?? [];
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return items.filter((llm) => {
      if (providerFilter !== 'all' && llm.provider !== providerFilter) return false;
      if (!normalizedSearch) return true;
      return (
        llm.model.toLowerCase().includes(normalizedSearch) ||
        (llm.label ?? '').toLowerCase().includes(normalizedSearch) ||
        llm.provider.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [llmsQuery.data, providerFilter, searchQuery]);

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
      getLlmColumns({
        togglingId,
        refreshingQuotaId,
        isReordering: reorderMutation.isPending,
        totalCount: filteredLlms.length,
        onRefreshQuota: async (llm) => {
          setRefreshingQuotaId(llm.id);
          try {
            await refreshQuotaMutation.mutateAsync(llm.id);
            showToast('Quota refreshed', 'success');
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : 'Could not refresh quota',
              'error',
            );
          } finally {
            setRefreshingQuotaId(null);
          }
        },
        onToggleActive: async (llm) => {
          setTogglingId(llm.id);
          try {
            await updateMutation.mutateAsync({
              id: llm.id,
              input: { isActive: !llm.isActive },
            });
            showToast(
              llm.isActive
                ? `Disabled "${llm.label || llm.model}"`
                : `Activated "${llm.label || llm.model}"`,
              'success',
            );
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : 'Could not update LLM status',
              'error',
            );
          } finally {
            setTogglingId(null);
          }
        },
        onMovePriority: async (llm, direction) => {
          const allItems = llmsQuery.data ?? [];
          const currentIdx = allItems.findIndex((item) => item.id === llm.id);
          const swapIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
          if (currentIdx < 0 || swapIdx < 0 || swapIdx >= allItems.length) return;

          const reordered = [...allItems];
          const [moved] = reordered.splice(currentIdx, 1);
          reordered.splice(swapIdx, 0, moved);

          try {
            await reorderMutation.mutateAsync(reordered.map((item) => item.id));
            showToast('Updated fallback priority', 'success');
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : 'Could not reorder priority',
              'error',
            );
          }
        },
        onView: (llm) => setSelectedLlmForDetail(llm),
        onEdit: (llm) => {
          navigate(`/llms/${llm.id}/edit`, {
            state: { returnSearch: searchParams.toString() },
          });
        },
        onDelete: (llm) => setLlmToDelete(llm),
      }),
    [
      filteredLlms.length,
      llmsQuery.data,
      navigate,
      refreshQuotaMutation,
      refreshingQuotaId,
      reorderMutation,
      searchParams,
      showToast,
      togglingId,
      updateMutation,
    ],
  );

  const table = useReactTable({
    data: filteredLlms,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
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

  async function handleConfirmDelete() {
    if (!llmToDelete) return;
    const currentRowsOnPage = table.getRowModel().rows.length;

    try {
      await deleteMutation.mutateAsync(llmToDelete.id);
      showToast(`Deleted "${llmToDelete.label || llmToDelete.model}"`, 'success');
      setLlmToDelete(null);

      if (currentRowsOnPage === 1 && pagination.pageIndex > 0) {
        updateQueryParams({ page: pagination.pageIndex });
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete LLM',
        'error',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">LLMs</h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your AI provider credentials, models, and fallback priorities.
          </p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => navigate('/llms/new')}>
          Add LLM
        </Button>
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
              aria-label="Search LLMs"
              placeholder="Search by label, model, or provider..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                if (pageParam !== 1) updateQueryParams({ page: 1 });
              }}
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Filter by provider"
            options={providerFilterOptions}
            value={providerFilter}
            onChange={(value) =>
              updateQueryParams({ provider: value, page: 1 })
            }
          />
        </div>

        <DataTable
          table={table}
          isLoading={llmsQuery.isLoading}
          errorMessage={
            llmsQuery.isError
              ? `Could not load LLMs: ${llmsQuery.error.message}`
              : undefined
          }
          onRetry={() => void llmsQuery.refetch()}
          emptyTitle="No LLMs configured yet"
          emptyDescription="Add an LLM provider and API key to power your assistant."
          emptyAction={
            <Button
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => navigate('/llms/new')}
            >
              Add LLM
            </Button>
          }
        />

        {!llmsQuery.isLoading && !llmsQuery.isError && filteredLlms.length > 0 && (
          <DataTablePagination table={table} />
        )}
      </section>

      <LlmDetailModal
        llm={selectedLlmForDetail}
        onClose={() => setSelectedLlmForDetail(null)}
      />

      <ConfirmDialog
        open={Boolean(llmToDelete)}
        title="Delete LLM configuration"
        message={
          llmToDelete
            ? `Delete "${llmToDelete.label || llmToDelete.model}"? This can't be undone.`
            : ''
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setLlmToDelete(null)}
      />
    </div>
  );
}
