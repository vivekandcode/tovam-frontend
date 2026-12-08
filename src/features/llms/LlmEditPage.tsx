import { useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, ErrorState, Spinner, useToast } from '../../components/common';
import { LlmForm } from './LlmForm';
import type { LlmFormValues } from './schema';
import { useLlm, useUpdateLlm } from './useLlms';

export function LlmEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const returnSearch = (location.state as { returnSearch?: string } | null)
    ?.returnSearch;
  const backUrl = returnSearch ? `/llms?${returnSearch}` : '/llms';

  const llmQuery = useLlm(id);
  const updateMutation = useUpdateLlm();

  async function handleSubmit(values: LlmFormValues) {
    if (!id) return;
    await updateMutation.mutateAsync({
      id,
      input: {
        provider: values.provider,
        model: values.model,
        label: values.label || undefined,
        baseUrl: values.baseUrl || undefined,
        apiFormat: values.apiFormat,
        isActive: values.isActive,
        ...(values.apiKey ? { apiKey: values.apiKey } : {}),
      },
    });
    showToast('LLM configuration updated', 'success');
    navigate(backUrl);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(backUrl)}
          leftIcon={<ArrowLeft size={15} />}
        >
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit LLM</h1>
          <p className="text-sm text-text-muted">
            Update model settings, fallback priority, or rotate API credentials.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        {llmQuery.isLoading && <Spinner label="Loading LLM configuration..." />}
        {llmQuery.isError && (
          <ErrorState
            message={`Could not load LLM: ${llmQuery.error.message}`}
            onRetry={() => void llmQuery.refetch()}
          />
        )}
        {llmQuery.data && (
          <LlmForm
            mode="edit"
            keyHint={llmQuery.data.keyHint}
            defaultValues={{
              provider: llmQuery.data.provider,
              label: llmQuery.data.label ?? '',
              model: llmQuery.data.model,
              baseUrl: llmQuery.data.baseUrl ?? '',
              apiFormat: llmQuery.data.apiFormat,
              isActive: llmQuery.data.isActive,
            }}
            isSubmitting={updateMutation.isPending}
            serverError={updateMutation.error}
            onSubmit={handleSubmit}
            onCancel={() => navigate(backUrl)}
          />
        )}
      </section>
    </div>
  );
}
