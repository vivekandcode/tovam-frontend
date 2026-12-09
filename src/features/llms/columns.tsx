import type { ColumnDef } from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  KeyRound,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Button } from '../../components/common';
import type { AiApiFormat, AiProvider, LlmConfig, QuotaSnapshot } from '../../types/llm';

const providerLabel: Record<AiProvider, string> = {
  gemini: 'Google Gemini',
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  ollama_cloud: 'Ollama Cloud',
  ollama_local: 'Ollama Local',
};

const apiFormatLabel: Record<AiApiFormat, string> = {
  OPENAI_COMPATIBLE: 'OpenAI Compatible',
  GEMINI: 'Gemini',
  ANTHROPIC: 'Anthropic',
};

function formatDate(value: string | null): string {
  if (!value) return 'Never';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Never';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
}

function formatDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(parsed);
}

function getQuotaDisplay(quota: QuotaSnapshot | null | undefined): {
  remainingText: string;
  resetText: string | null;
} | null {
  if (!quota) return null;

  if (quota.creditRemaining !== undefined && quota.creditRemaining !== null) {
    return {
      remainingText: `$${quota.creditRemaining.toFixed(2)} left`,
      resetText: quota.creditReset ? `Resets ${quota.creditReset}` : null,
    };
  }

  if (quota.remainingRequests !== undefined && quota.remainingRequests !== null) {
    const limitPart =
      quota.limitRequests !== undefined && quota.limitRequests !== null
        ? ` / ${quota.limitRequests.toLocaleString()}`
        : '';
    const resetFormatted = formatDateTime(quota.requestsResetAt);
    return {
      remainingText: `${quota.remainingRequests.toLocaleString()}${limitPart} req`,
      resetText: resetFormatted ? `Resets ${resetFormatted}` : null,
    };
  }

  if (quota.remainingTokens !== undefined && quota.remainingTokens !== null) {
    const limitPart =
      quota.limitTokens !== undefined && quota.limitTokens !== null
        ? ` / ${quota.limitTokens.toLocaleString()}`
        : '';
    const resetFormatted = formatDateTime(quota.tokensResetAt);
    return {
      remainingText: `${quota.remainingTokens.toLocaleString()}${limitPart} tok`,
      resetText: resetFormatted ? `Resets ${resetFormatted}` : null,
    };
  }

  return null;
}

export interface LlmColumnActions {
  onToggleActive: (llm: LlmConfig) => void;
  onMovePriority: (llm: LlmConfig, direction: 'up' | 'down') => void;
  onRefreshQuota: (llm: LlmConfig) => void;
  onView: (llm: LlmConfig) => void;
  onEdit: (llm: LlmConfig) => void;
  onDelete: (llm: LlmConfig) => void;
  togglingId?: string | null;
  refreshingQuotaId?: string | null;
  isReordering?: boolean;
  totalCount: number;
}

export function getLlmColumns({
  onToggleActive,
  onMovePriority,
  onRefreshQuota,
  onView,
  onEdit,
  onDelete,
  togglingId,
  refreshingQuotaId,
  isReordering = false,
  totalCount,
}: LlmColumnActions): ColumnDef<LlmConfig>[] {
  return [
    {
      id: 'model',
      header: 'LLM',
      cell: ({ row }) => {
        const llm = row.original;
        return (
          <div className="min-w-0">
            <p className="font-medium text-text">{llm.label || llm.model}</p>
            <p className="mt-0.5 font-mono text-xs text-text-muted">
              {llm.label ? llm.model : llm.baseUrl || 'Default endpoint'}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'provider',
      header: 'Provider',
      cell: ({ row }) => (
        <span className="inline-flex rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-xs font-medium text-text-secondary">
          {providerLabel[row.original.provider] ?? row.original.provider}
        </span>
      ),
    },
    {
      accessorKey: 'apiFormat',
      header: 'API Format',
      cell: ({ row }) => (
        <span className="text-xs text-text-muted">
          {apiFormatLabel[row.original.apiFormat]}
        </span>
      ),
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
      accessorKey: 'priority',
      header: 'Priority',
      cell: ({ row }) => {
        const llm = row.original;
        const index = row.index;
        return (
          <div className="flex items-center gap-1">
            <span className="w-6 text-xs font-medium text-text-secondary">
              #{llm.priority ?? index}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={isReordering || index === 0}
              onClick={() => onMovePriority(llm, 'up')}
              aria-label={`Move ${llm.label || llm.model} up`}
              className="!p-1"
            >
              <ArrowUp size={13} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={isReordering || index >= totalCount - 1}
              onClick={() => onMovePriority(llm, 'down')}
              aria-label={`Move ${llm.label || llm.model} down`}
              className="!p-1"
            >
              <ArrowDown size={13} />
            </Button>
          </div>
        );
      },
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      cell: ({ row }) => {
        const llm = row.original;
        return (
          <Button
            variant={llm.isActive ? 'secondary' : 'ghost'}
            size="sm"
            loading={togglingId === llm.id}
            onClick={() => onToggleActive(llm)}
            className={
              llm.isActive
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'text-text-muted'
            }
          >
            {llm.isActive ? (
              <>
                <CheckCircle2 size={13} aria-hidden="true" />
                Active (Disable)
              </>
            ) : (
              'Enable'
            )}
          </Button>
        );
      },
    },
    {
      id: 'quota',
      header: 'Quota',
      cell: ({ row }) => {
        const llm = row.original;
        const display = getQuotaDisplay(llm.quotaSnapshot);
        const canRefresh = llm.provider === 'openrouter';

        if (!display && !canRefresh) {
          return null;
        }

        return (
          <div className="flex items-center gap-2">
            {display && (
              <div className="min-w-0 text-xs">
                <p className="font-medium text-text">{display.remainingText}</p>
                {display.resetText && (
                  <p className="text-[11px] text-text-muted">{display.resetText}</p>
                )}
              </div>
            )}
            {canRefresh && (
              <Button
                variant="ghost"
                size="sm"
                loading={refreshingQuotaId === llm.id}
                onClick={() => onRefreshQuota(llm)}
                aria-label={`Refresh quota for ${llm.label || llm.model}`}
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
              onClick={() => onView(llm)}
              aria-label={`View details for ${llm.label || llm.model}`}
            >
              <Eye size={15} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(llm)}
              aria-label={`Edit ${llm.label || llm.model}`}
            >
              <Pencil size={15} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(llm)}
              aria-label={`Delete ${llm.label || llm.model}`}
              className="text-text-muted hover:bg-rose-500/10 hover:text-rose-500 dark:hover:text-rose-300"
            >
              <Trash2 size={15} />
            </Button>
          </div>
        );
      },
    },
  ];
}
