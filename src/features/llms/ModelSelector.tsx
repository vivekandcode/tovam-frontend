import { useMemo, useState } from 'react';
import { Check, RefreshCw, Search } from 'lucide-react';
import { Button, Input } from '../../components/common';
import type { DiscoveredModel } from '../../types/llm';

export interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
  models: DiscoveredModel[];
  supportsDiscovery: boolean;
  isDiscovering: boolean;
  discoveryError?: string | null;
  onFetchModels: () => void;
  error?: string;
}

export function ModelSelector({
  value,
  onChange,
  models,
  supportsDiscovery,
  isDiscovering,
  discoveryError,
  onFetchModels,
  error,
}: ModelSelectorProps) {
  const [manualMode, setManualMode] = useState(false);
  const [filterText, setFilterText] = useState('');

  const filteredModels = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
    );
  }, [models, filterText]);

  const showDropdown = supportsDiscovery && !manualMode && models.length > 0;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-text-secondary">
          Model <span className="text-rose-500 dark:text-rose-400">*</span>
        </span>
        <div className="flex items-center gap-2">
          {supportsDiscovery && (
            <Button
              variant="secondary"
              size="sm"
              loading={isDiscovering}
              onClick={onFetchModels}
              leftIcon={<RefreshCw size={13} />}
            >
              Fetch Models
            </Button>
          )}
          {supportsDiscovery && models.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setManualMode((prev) => !prev)}
            >
              {manualMode ? 'Choose from list' : 'Enter manually'}
            </Button>
          )}
        </div>
      </div>

      {discoveryError && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">
          {discoveryError}
        </p>
      )}

      {showDropdown ? (
        <div className="space-y-2 rounded-xl border border-border bg-surface-input p-3">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute top-3 left-3 text-text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Filter discovered models"
              placeholder={`Search ${models.length} discovered models...`}
              value={filterText}
              onChange={(event) => setFilterText(event.target.value)}
              className="pl-9"
            />
          </div>

          <div
            role="listbox"
            aria-label="Available models"
            className="max-h-48 space-y-1 overflow-y-auto pr-1"
          >
            {filteredModels.length === 0 ? (
              <p className="py-3 text-center text-xs text-text-muted">
                No models match "{filterText}".
              </p>
            ) : (
              filteredModels.map((model) => {
                const selected = value === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => onChange(model.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                      selected
                        ? 'bg-primary/15 font-semibold text-primary-subtle'
                        : 'text-text-secondary hover:bg-surface-hover hover:text-text'
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      {model.name !== model.id ? `${model.name} (${model.id})` : model.id}
                    </span>
                    {selected && <Check size={14} className="shrink-0 text-primary" />}
                  </button>
                );
              })
            )}
          </div>

          {value && (
            <p className="text-xs text-text-muted">
              Selected model: <span className="font-mono text-text">{value}</span>
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}
        </div>
      ) : (
        <Input
          aria-label="Model ID"
          required
          maxLength={120}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="e.g. gpt-4o, gemini-2.5-flash, llama-3.3-70b-versatile"
          helperText={
            supportsDiscovery
              ? 'Enter a model ID manually or click Fetch Models above after entering your API key.'
              : 'Enter the model ID supported by this provider.'
          }
          error={error}
        />
      )}
    </div>
  );
}

