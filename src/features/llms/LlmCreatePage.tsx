import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, useToast } from '../../components/common';
import { LlmForm } from './LlmForm';
import type { LlmFormValues } from './schema';
import { useCreateLlm } from './useLlms';

export function LlmCreatePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const createMutation = useCreateLlm();

  async function handleSubmit(values: LlmFormValues) {
    await createMutation.mutateAsync({
      provider: values.provider,
      model: values.model,
      apiKey: values.apiKey?.trim() || undefined,
      label: values.label || undefined,
      baseUrl: values.baseUrl || undefined,
      apiFormat: values.apiFormat,
      isActive: values.isActive,
    });
    showToast('LLM configuration added', 'success');
    navigate('/llms?page=1');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/llms')}
          leftIcon={<ArrowLeft size={15} />}
        >
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add LLM</h1>
          <p className="text-sm text-text-muted">
            Select a provider, discover models, test your connection, and save.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        <LlmForm
          mode="create"
          isSubmitting={createMutation.isPending}
          serverError={createMutation.error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/llms')}
        />
      </section>
    </div>
  );
}
