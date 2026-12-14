import { useMemo, useState } from 'react';
import { Plus, RefreshCw, Search, X } from 'lucide-react';
import { Button, Checkbox, Input } from '../../components/common';
import type { DiscoveredModel, ProviderModelSelection } from '../../types/llm';

export interface MultiModelSelectorProps {
  selectedModels: ProviderModelSelection[];
  onChange: (models: ProviderModelSelection[]) => void;
  discoveredModels: DiscoveredModel[];
  supportsDiscovery: boolean;
  isDiscovering: boolean;
  discoveryError?: string | null;
  onFetchModels: () => void;
  error?: string;
}

export function MultiModelSelector({
  selectedModels,
  onChange,
  discoveredModels,
  supportsDiscovery,
  isDiscovering,
  discoveryError,
  onFetchModels,
  error,
}: MultiModelSelectorProps) {
  const [filterText, setFilterText] = useState('');
  const [manualModelId, setManualModelId] = useState('');

  const selectedIds = useMemo(
    () => new Set(selectedModels.map((m) => m.model)),
    [selectedModels],
  );

  const filteredModels = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return discoveredModels;
    return discoveredModels.filter(
      (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
    );
  }, [discoveredModels, filterText]);

  function toggleModel(model: DiscoveredModel) {
    if (selectedIds.has(model.id)) {
      onChange(selectedModels.filter((m) => m.model !== model.id));
    } else {
      onChange([
        ...selectedModels,
        {
          model: model.id,
          displayName: model.name !== model.id ? model.name : undefined,
        },
      ]);
    }
  }

  function handleAddManual() {
    const trimmed = manualModelId.trim();
    if (!trimmed || selectedIds.has(trimmed)) {
      setManualModelId('');
      return;
    }
    onChange([...selectedModels, { model: trimmed }]);
    setManualModelId('');
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-text-secondary">
          Models ({selectedModels.length} selected){' '}
          <span className="text-rose-500 dark:text-rose-400">*</span>
        </span>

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
      </div>

      {discoveryError && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">
          {discoveryError}
        </p>
      )}

      {/* Selected model chips */}
      {selectedModels.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedModels.map((item) => (
            <span
              key={item.model}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary-subtle"
            >
              <span className="max-w-[200px] truncate font-mono">
                {item.model}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange(selectedModels.filter((m) => m.model !== item.model))
                }
                aria-label={`Remove ${item.model}`}
                className="rounded-full p-0.5 hover:bg-primary/20"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Discovered models checklist */}
      {supportsDiscovery && discoveredModels.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border bg-surface-input p-3">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute top-3 left-3 text-text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Filter discovered models"
              placeholder={`Search ${discoveredModels.length} available models...`}
              value={filterText}
              onChange={(event) => setFilterText(event.target.value)}
              className="pl-9"
            />
          </div>

          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {filteredModels.length === 0 ? (
              <p className="py-3 text-center text-xs text-text-muted">
                No models match &quot;{filterText}&quot;.
              </p>
            ) : (
              filteredModels.map((model) => (
                <Checkbox
                  key={model.id}
                  label={model.name !== model.id ? model.name : model.id}
                  description={model.name !== model.id ? model.id : undefined}
                  checked={selectedIds.has(model.id)}
                  onChange={() => toggleModel(model)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* Manual model ID entry */}
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            label="Add model ID manually"
            maxLength={120}
            value={manualModelId}
            onChange={(event) => setManualModelId(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleAddManual();
              }
            }}
            placeholder="e.g. llama-3.3-70b-versatile, gemini-2.5-flash"
          />
        </div>
        <Button
          variant="secondary"
          onClick={handleAddManual}
          disabled={!manualModelId.trim()}
          leftIcon={<Plus size={14} />}
        >
          Add
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}

