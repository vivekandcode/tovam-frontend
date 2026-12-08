import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, useToast } from '../../components/common';
import { TaskForm } from './TaskForm';
import type { TaskFormValues } from './schema';
import { useCreateTask } from './useTasks';

export function TaskCreatePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const createMutation = useCreateTask();

  async function handleSubmit(values: TaskFormValues) {
    await createMutation.mutateAsync({
      title: values.title,
      description: values.description || undefined,
      dueAt: values.dueAt || undefined,
    });
    showToast('Task created', 'success');
    navigate('/tasks?page=1');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/tasks')}
          leftIcon={<ArrowLeft size={15} />}
        >
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">New task</h1>
          <p className="text-sm text-text-muted">Add a task to your workspace.</p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        <TaskForm
          mode="create"
          isSubmitting={createMutation.isPending}
          serverError={createMutation.error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/tasks')}
        />
      </section>
    </div>
  );
}

