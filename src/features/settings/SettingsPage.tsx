import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import {
  Button,
  ErrorState,
  Input,
  Select,
  Spinner,
  useToast,
} from '../../components/common';
import type { SupportedCurrency } from '../../types/settings';
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from './currency.utils';
import { useSettings, useUpdateSettings } from './useSettings';

export function SettingsPage() {
  const { showToast } = useToast();
  const settingsQuery = useSettings();
  const updateMutation = useUpdateSettings();

  const [currency, setCurrency] = useState<SupportedCurrency>(DEFAULT_CURRENCY);
  const [autoSaveDelaySeconds, setAutoSaveDelaySeconds] = useState<string>('2');

  useEffect(() => {
    if (settingsQuery.data?.currency) {
      setCurrency(settingsQuery.data.currency);
    }
    if (typeof settingsQuery.data?.autoSaveDelaySeconds === 'number') {
      setAutoSaveDelaySeconds(String(settingsQuery.data.autoSaveDelaySeconds));
    }
  }, [settingsQuery.data?.currency, settingsQuery.data?.autoSaveDelaySeconds]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedDelay = Number(autoSaveDelaySeconds);
    const normalizedDelay = Number.isFinite(parsedDelay)
      ? Math.max(0, Math.min(60, Math.round(parsedDelay)))
      : 2;
    try {
      await updateMutation.mutateAsync({
        currency,
        autoSaveDelaySeconds: normalizedDelay,
      });
      setAutoSaveDelaySeconds(String(normalizedDelay));
      showToast('Settings saved', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not save settings',
        'error',
      );
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">
          Configure your personal workspace preferences.
        </p>
      </div>

      {settingsQuery.isLoading ? (
        <Spinner label="Loading settings..." />
      ) : settingsQuery.isError ? (
        <ErrorState
          message={
            settingsQuery.error instanceof Error
              ? settingsQuery.error.message
              : 'Could not load settings'
          }
          onRetry={() => void settingsQuery.refetch()}
        />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-border bg-surface-card p-6"
        >
          <Select
            label="Default Currency"
            helperText="Used to display amounts across MyExpenses. Defaults to Indian Rupee (INR)."
            options={CURRENCY_OPTIONS.map((item) => ({
              label: item.label,
              value: item.value,
            }))}
            value={currency}
            onChange={(value) => setCurrency(value as SupportedCurrency)}
            isSearchable
            disabled={updateMutation.isPending}
          />

          <Input
            label="Auto-save after (seconds)"
            type="number"
            min={0}
            max={60}
            step={1}
            value={autoSaveDelaySeconds}
            onChange={(event) => setAutoSaveDelaySeconds(event.target.value)}
            disabled={updateMutation.isPending}
            helperText="Delay before saving checklist changes automatically (0–60 seconds). Defaults to 2 seconds."
          />

          <div className="flex justify-end border-t border-border pt-4">
            <Button
              type="submit"
              loading={updateMutation.isPending}
              leftIcon={<Save size={16} />}
            >
              Save settings
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
