import { useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, ErrorState, Spinner, useToast } from '../../components/common';
import { TaskForm } from './TaskForm';
import type { TaskFormValues } from './schema';
import { useTask, useUpdateTask } from './useTasks';

function toDateInputValue(isoDate: string | null): string {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

export function TaskEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const returnSearch = (location.state as { returnSearch?: string } | null)?.returnSearch;
  const backUrl = returnSearch ? `/tasks?${returnSearch}` : '/tasks';

  const taskQuery = useTask(id);
  const updateMutation = useUpdateTask();

  async function handleSubmit(values: TaskFormValues) {
    if (!id) return;
    await updateMutation.mutateAsync({
      id,
      input: {
        title: values.title,
        description: values.description ? values.description : null,
        status: values.status,
        dueAt: values.dueAt ? values.dueAt : null,
      },
    });
    showToast('Task updated', 'success');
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
          <h1 className="text-2xl font-bold tracking-tight">Edit task</h1>
          <p className="text-sm text-text-muted">Update task details and status.</p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        {taskQuery.isLoading && <Spinner label="Loading task..." />}
        {taskQuery.isError && (
          <ErrorState
            message={`Could not load task: ${taskQuery.error.message}`}
            onRetry={() => void taskQuery.refetch()}
          />
        )}
        {taskQuery.data && (
          <TaskForm
            mode="edit"
            defaultValues={{
              title: taskQuery.data.title,
              description: taskQuery.data.description ?? '',
              status: taskQuery.data.status,
              dueAt: toDateInputValue(taskQuery.data.dueAt),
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

