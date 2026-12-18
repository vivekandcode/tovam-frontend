import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Pencil,
} from 'lucide-react';
import {
  Button,
  ErrorState,
  MarkdownMessage,
  Spinner,
  toggleMarkdownCheckboxAt,
  useToast,
} from '../../components/common';
import type { TaskStatus } from '../../types/task';
import { useSettings } from '../settings/useSettings';
import { useTask, useUpdateTask } from './useTasks';

const statusMeta: Record<TaskStatus, { label: string; className: string }> = {
  todo: {
    label: 'To do',
    className: 'bg-surface-hover text-text-secondary border-border',
  },
  in_progress: {
    label: 'In progress',
    className:
      'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300 dark:border-amber-400/20',
  },
  done: {
    label: 'Done',
    className:
      'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300 dark:border-emerald-400/20',
  },
};

function formatDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
}

export function TaskViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const returnSearch = (location.state as { returnSearch?: string } | null)?.returnSearch;
  const backUrl = returnSearch ? `/tasks?${returnSearch}` : '/tasks';

  const taskQuery = useTask(id);
  const settingsQuery = useSettings();
  const updateMutation = useUpdateTask();

  const task = taskQuery.data;
  const isDone = task?.status === 'done';

  const autoSaveDelayMs =
    (settingsQuery.data?.autoSaveDelaySeconds ?? 2) * 1000;

  const [draftDescription, setDraftDescription] = useState<string | null>(null);
  const [hasPendingSave, setHasPendingSave] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [isFlushingOnLeave, setIsFlushingOnLeave] = useState(false);

  const debounceTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const pendingDescriptionRef = useRef<string | null>(null);
  const taskIdRef = useRef<string | undefined>(id);
  const mutateRef = useRef(updateMutation.mutateAsync);

  useEffect(() => {
    taskIdRef.current = task?.id ?? id;
  }, [task?.id, id]);

  useEffect(() => {
    mutateRef.current = updateMutation.mutateAsync;
  }, [updateMutation.mutateAsync]);

  useEffect(() => {
    setDraftDescription(null);
    pendingDescriptionRef.current = null;
    setHasPendingSave(false);
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setRemainingSeconds(0);
  }, [id]);

  const flushPendingSave = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setRemainingSeconds(0);
    const pending = pendingDescriptionRef.current;
    const targetId = taskIdRef.current;
    if (pending === null || !targetId) return;

    pendingDescriptionRef.current = null;
    setHasPendingSave(false);
    try {
      await mutateRef.current({
        id: targetId,
        input: { description: pending },
      });
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not save checklist changes',
        'error',
      );
    }
  }, [showToast]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (pendingDescriptionRef.current !== null) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      if (countdownIntervalRef.current !== null) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      if (pendingDescriptionRef.current !== null && taskIdRef.current) {
        const pending = pendingDescriptionRef.current;
        const targetId = taskIdRef.current;
        pendingDescriptionRef.current = null;
        void mutateRef.current({
          id: targetId,
          input: { description: pending },
        });
      }
    };
  }, []);

  async function navigateAfterSave(path: string, state?: unknown) {
    if (pendingDescriptionRef.current !== null) {
      setIsFlushingOnLeave(true);
      try {
        await flushPendingSave();
      } finally {
        setIsFlushingOnLeave(false);
      }
    }
    navigate(path, state !== undefined ? { state } : undefined);
  }

  async function handleToggleStatus() {
    if (!task) return;
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      await updateMutation.mutateAsync({
        id: task.id,
        input: { status: nextStatus },
      });
      showToast(
        nextStatus === 'done' ? 'Task completed' : 'Task reopened',
        'success',
      );
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not update task',
        'error',
      );
    }
  }

  function handleToggleCheckbox(checkboxIndex: number) {
    const currentDescription =
      pendingDescriptionRef.current ?? draftDescription ?? task?.description;
    if (!currentDescription) return;
    const nextDescription = toggleMarkdownCheckboxAt(
      currentDescription,
      checkboxIndex,
    );
    setDraftDescription(nextDescription);
    pendingDescriptionRef.current = nextDescription;
    setHasPendingSave(true);

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }

    const delaySeconds = Math.max(0, Math.round(autoSaveDelayMs / 1000));
    setRemainingSeconds(delaySeconds);
    if (delaySeconds > 0) {
      countdownIntervalRef.current = window.setInterval(() => {
        setRemainingSeconds((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void flushPendingSave();
    }, autoSaveDelayMs);
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            disabled={isFlushingOnLeave}
            onClick={() => void navigateAfterSave(backUrl)}
            leftIcon={<ArrowLeft size={15} />}
          >
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Task details</h1>
            <p className="text-sm text-text-muted">
              View task notes, checklist progress, and schedule.
            </p>
          </div>
        </div>

        {task && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={updateMutation.isPending}
              leftIcon={
                isDone ? <Circle size={15} /> : <CheckCircle2 size={15} />
              }
              onClick={() => void handleToggleStatus()}
            >
              {isDone ? 'Reopen task' : 'Mark complete'}
            </Button>
            <Button
              size="sm"
              disabled={isFlushingOnLeave}
              leftIcon={<Pencil size={15} />}
              onClick={() =>
                void navigateAfterSave(`/tasks/${task.id}/edit`, {
                  returnSearch,
                })
              }
            >
              Edit task
            </Button>
          </div>
        )}
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-6">
        {taskQuery.isLoading && <Spinner label="Loading task..." />}
        {taskQuery.isError && (
          <ErrorState
            message={`Could not load task: ${taskQuery.error.message}`}
            onRetry={() => void taskQuery.refetch()}
          />
        )}
        {task && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div className="min-w-0 space-y-2">
                <h2
                  className={`break-words text-xl font-semibold ${
                    isDone ? 'text-text-muted line-through' : 'text-text'
                  }`}
                >
                  {task.title}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${statusMeta[task.status].className}`}
                  >
                    {task.status === 'in_progress' && (
                      <Clock size={12} aria-hidden="true" />
                    )}
                    {statusMeta[task.status].label}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={13} aria-hidden="true" />
                    Due: {formatDate(task.dueAt)}
                  </span>
                  <span>Updated: {formatDate(task.updatedAt)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Description
                </h3>
                {(isFlushingOnLeave || updateMutation.isPending) ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-primary-soft">
                    <Loader2 size={12} className="animate-spin" />
                    Saving changes...
                  </span>
                ) : hasPendingSave ? (
                  <span className="text-xs text-text-muted">
                    New changes will be saved in {remainingSeconds}{' '}
                    {remainingSeconds === 1 ? 'second' : 'seconds'}
                  </span>
                ) : null}
              </div>
              {(draftDescription ?? task.description) ? (
                <div className="rounded-xl border border-border bg-surface-input/50 p-4">
                  <MarkdownMessage
                    content={draftDescription ?? task.description ?? ''}
                    onToggleCheckbox={handleToggleCheckbox}
                  />
                </div>
              ) : (
                <p className="text-sm text-text-muted italic">
                  No description added for this task.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

