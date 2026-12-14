import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, useToast } from '../../components/common';
import { ProviderForm, type ProviderFormSubmitValues } from './ProviderForm';
import { useCreateProviderConnection } from './useLlms';

export function ProviderCreatePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const createMutation = useCreateProviderConnection();

  async function handleSubmit(values: ProviderFormSubmitValues) {
    await createMutation.mutateAsync({
      provider: values.provider,
      label: values.label || undefined,
      apiKey: values.apiKey?.trim() || undefined,
      baseUrl: values.baseUrl || undefined,
      apiFormat: values.apiFormat,
      isEnabled: values.isEnabled,
      models: values.models,
    });
    showToast('LLM provider saved', 'success');
    navigate('/llm-providers');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/llm-providers')}
          leftIcon={<ArrowLeft size={15} />}
        >
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add LLM Provider</h1>
          <p className="text-sm text-text-muted">
            Connect a provider key once and select multiple models under it.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        <ProviderForm
          mode="create"
          isSubmitting={createMutation.isPending}
          serverError={createMutation.error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/llm-providers')}
        />
      </section>
    </div>
  );
}

