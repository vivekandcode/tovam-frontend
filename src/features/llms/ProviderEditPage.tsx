import { useNavigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, ErrorState, Spinner, useToast } from '../../components/common';
import { ProviderForm, type ProviderFormSubmitValues } from './ProviderForm';
import {
  useProviderConnection,
  useUpdateProviderConnection,
} from './useLlms';

export function ProviderEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const providerQuery = useProviderConnection(id);
  const updateMutation = useUpdateProviderConnection();

  async function handleSubmit(values: ProviderFormSubmitValues) {
    if (!id) return;
    await updateMutation.mutateAsync({
      id,
      input: {
        provider: values.provider,
        label: values.label || undefined,
        baseUrl: values.baseUrl || undefined,
        apiFormat: values.apiFormat,
        isEnabled: values.isEnabled,
        models: values.models,
        ...(values.apiKey ? { apiKey: values.apiKey } : {}),
      },
    });
    showToast('LLM provider updated', 'success');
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
          <h1 className="text-2xl font-bold tracking-tight">Edit LLM Provider</h1>
          <p className="text-sm text-text-muted">
            Manage selected models, update credentials, or toggle provider status.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        {providerQuery.isLoading && <Spinner label="Loading provider..." />}
        {providerQuery.isError && (
          <ErrorState
            message={`Could not load provider: ${providerQuery.error.message}`}
            onRetry={() => void providerQuery.refetch()}
          />
        )}
        {providerQuery.data && (
          <ProviderForm
            mode="edit"
            providerId={providerQuery.data.id}
            keyHint={providerQuery.data.keyHint}
            defaultValues={{
              provider: providerQuery.data.provider,
              label: providerQuery.data.label ?? '',
              baseUrl: providerQuery.data.baseUrl ?? '',
              apiFormat: providerQuery.data.apiFormat,
              isEnabled: providerQuery.data.isEnabled,
              models: providerQuery.data.models.map((m) => ({
                model: m.model,
                displayName: m.displayName ?? undefined,
              })),
            }}
            isSubmitting={updateMutation.isPending}
            serverError={updateMutation.error}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/llm-providers')}
          />
        )}
      </section>
    </div>
  );
}

