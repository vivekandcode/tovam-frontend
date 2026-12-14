import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
} from '@tanstack/react-table';
import {
  KeyRound,
  ListOrdered,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DataTablePagination,
  Input,
  useToast,
} from '../../components/common';
import type { AiProvider, ProviderConnection } from '../../types/llm';
import {
  useDeleteProviderConnection,
  useProviderConnections,
  useUpdateProviderConnection,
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

export function ProvidersListPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [providerToDelete, setProviderToDelete] =
    useState<ProviderConnection | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const providersQuery = useProviderConnections();
  const updateMutation = useUpdateProviderConnection();
  const deleteMutation = useDeleteProviderConnection();

  const filteredProviders = useMemo(() => {
    const items = providersQuery.data ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (p) =>
        p.provider.toLowerCase().includes(q) ||
        (p.label ?? '').toLowerCase().includes(q) ||
        p.models.some((m) => m.model.toLowerCase().includes(q)),
    );
  }, [providersQuery.data, searchQuery]);

  const columns = useMemo<ColumnDef<ProviderConnection>[]>(
    () => [
      {
        id: 'provider',
        header: 'Provider',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-0">
              <p className="font-medium text-text">
                {item.label || providerLabel[item.provider] || item.provider}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {providerLabel[item.provider] ?? item.provider}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: 'keyHint',
        header: 'Credential',
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-text-muted">
            <KeyRound size={12} aria-hidden="true" />
            {row.original.keyHint}
          </span>
        ),
      },
      {
        id: 'models',
        header: 'Selected Models',
        cell: ({ row }) => {
          const models = row.original.models ?? [];
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {models.slice(0, 3).map((m) => (
                <span
                  key={m.id}
                  className="rounded-full border border-border bg-surface-hover px-2 py-0.5 font-mono text-[11px] text-text-secondary"
                >
                  {m.model}
                </span>
              ))}
              {models.length > 3 && (
                <span className="text-xs text-text-muted">
                  +{models.length - 3} more
                </span>
              )}
              {models.length === 0 && (
                <span className="text-xs text-text-muted">No models</span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'isEnabled',
        header: 'Status',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <Button
              variant={item.isEnabled ? 'secondary' : 'ghost'}
              size="sm"
              loading={togglingId === item.id}
              onClick={async () => {
                setTogglingId(item.id);
                try {
                  await updateMutation.mutateAsync({
                    id: item.id,
                    input: { isEnabled: !item.isEnabled },
                  });
                  showToast(
                    item.isEnabled ? 'Provider disabled' : 'Provider enabled',
                    'success',
                  );
                } catch (error) {
                  showToast(
                    error instanceof Error
                      ? error.message
                      : 'Could not update provider',
                    'error',
                  );
                } finally {
                  setTogglingId(null);
                }
              }}
              className={
                item.isEnabled
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'text-text-muted'
              }
            >
              {item.isEnabled ? 'Enabled' : 'Disabled'}
            </Button>
          );
        },
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(`/llm-providers/${item.id}/edit`)}
                aria-label={`Edit ${item.label || item.provider}`}
              >
                <Pencil size={15} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setProviderToDelete(item)}
                aria-label={`Delete ${item.label || item.provider}`}
                className="text-text-muted hover:bg-rose-500/10 hover:text-rose-500 dark:hover:text-rose-300"
              >
                <Trash2 size={15} />
              </Button>
            </div>
          );
        },
      },
    ],
    [navigate, showToast, togglingId, updateMutation],
  );

  const table = useReactTable({
    data: filteredProviders,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { pagination },
    onPaginationChange: setPagination,
  });

  async function handleConfirmDelete() {
    if (!providerToDelete) return;
    try {
      await deleteMutation.mutateAsync(providerToDelete.id);
      showToast('Provider deleted', 'success');
      setProviderToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete provider',
        'error',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">LLM Providers</h1>
          <p className="mt-1 text-sm text-text-muted">
            Configure provider API keys once and select multiple models under each provider.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/fallback-chain">
            <Button variant="secondary" leftIcon={<ListOrdered size={16} />}>
              Fallback Chain
            </Button>
          </Link>
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => navigate('/llm-providers/new')}
          >
            Add Provider
          </Button>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 relative max-w-md">
          <Search
            size={16}
            className="pointer-events-none absolute top-3.5 left-3.5 text-text-muted"
            aria-hidden="true"
          />
          <Input
            aria-label="Search providers"
            placeholder="Search by provider, label, or model..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            className="pl-10"
          />
        </div>

        <DataTable
          table={table}
          isLoading={providersQuery.isLoading}
          errorMessage={
            providersQuery.isError
              ? `Could not load providers: ${providersQuery.error.message}`
              : undefined
          }
          onRetry={() => void providersQuery.refetch()}
          emptyTitle="No LLM providers configured yet"
          emptyDescription="Add a provider API key and select the models you want to use."
          emptyAction={
            <Button
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => navigate('/llm-providers/new')}
            >
              Add Provider
            </Button>
          }
        />

        {!providersQuery.isLoading &&
          !providersQuery.isError &&
          filteredProviders.length > 0 && <DataTablePagination table={table} />}
      </section>

      <ConfirmDialog
        open={Boolean(providerToDelete)}
        title="Delete LLM Provider"
        message={
          providerToDelete
            ? `Delete "${providerToDelete.label || providerToDelete.provider}" and all of its selected models? This can't be undone.`
            : ''
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setProviderToDelete(null)}
      />
    </div>
  );
}

