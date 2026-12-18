import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  type PaginationState,
} from '@tanstack/react-table';
import { Plus, Search } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  DataTable,
  DataTablePagination,
  Input,
  Select,
  useToast,
} from '../../components/common';
import type { Task, TaskStatus } from '../../types/task';
import { useSettings } from '../settings/useSettings';
import { getTaskColumns } from './columns';
import { useDeleteTask, useTasks, useUpdateTask } from './useTasks';

const filterOptions = [
  { label: 'All statuses', value: 'all' },
  { label: 'To do', value: 'todo' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'Done', value: 'done' },
];

export function TasksListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);
  const pageSizeParam = Math.max(5, Number(searchParams.get('pageSize') ?? '10') || 10);
  const statusFilter = (searchParams.get('status') ?? 'all') as 'all' | TaskStatus;
  const [searchQuery, setSearchQuery] = useState('');
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const tasksQuery = useTasks();
  const settingsQuery = useSettings();
  const updateMutation = useUpdateTask();
  const deleteMutation = useDeleteTask();

  const autoSaveDelayMs =
    (settingsQuery.data?.autoSaveDelaySeconds ?? 2) * 1000;

  const [draftDescriptions, setDraftDescriptions] = useState<
    Record<string, string>
  >({});
  const pendingDescriptionsRef = useRef<Record<string, string>>({});
  const debounceTimersRef = useRef<Record<string, number>>({});
  const mutateRef = useRef(updateMutation.mutateAsync);

  useEffect(() => {
    mutateRef.current = updateMutation.mutateAsync;
  }, [updateMutation.mutateAsync]);

  useEffect(() => {
    const timers = debounceTimersRef.current;
    const pendingMap = pendingDescriptionsRef.current;
    return () => {
      for (const timerId of Object.values(timers)) {
        window.clearTimeout(timerId);
      }
      for (const [taskId, description] of Object.entries(pendingMap)) {
        void mutateRef.current({ id: taskId, input: { description } });
      }
    };
  }, []);

  const filteredTasks = useMemo(() => {
    const items = (tasksQuery.data ?? []).map((task) =>
      draftDescriptions[task.id] !== undefined
        ? { ...task, description: draftDescriptions[task.id] }
        : task,
    );
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return items.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return (
        task.title.toLowerCase().includes(normalizedSearch) ||
        (task.description ?? '').toLowerCase().includes(normalizedSearch)
      );
    });
  }, [tasksQuery.data, draftDescriptions, statusFilter, searchQuery]);

  const pagination: PaginationState = {
    pageIndex: pageParam - 1,
    pageSize: pageSizeParam,
  };

  function updateQueryParams(updates: Record<string, string | number>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  }

  const columns = useMemo(
    () =>
      getTaskColumns({
        updatingTaskId,
        onView: (task) => {
          navigate(`/tasks/${task.id}`, {
            state: { returnSearch: searchParams.toString() },
          });
        },
        onToggleStatus: async (task) => {
          const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
          setUpdatingTaskId(task.id);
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
          } finally {
            setUpdatingTaskId(null);
          }
        },
        onToggleDescriptionCheckbox: (task, nextDescription) => {
          setDraftDescriptions((prev) => ({
            ...prev,
            [task.id]: nextDescription,
          }));
          pendingDescriptionsRef.current[task.id] = nextDescription;

          const existingTimer = debounceTimersRef.current[task.id];
          if (existingTimer !== undefined) {
            window.clearTimeout(existingTimer);
          }

          debounceTimersRef.current[task.id] = window.setTimeout(async () => {
            delete debounceTimersRef.current[task.id];
            const descriptionToSave = pendingDescriptionsRef.current[task.id];
            if (descriptionToSave === undefined) return;
            delete pendingDescriptionsRef.current[task.id];

            try {
              await mutateRef.current({
                id: task.id,
                input: { description: descriptionToSave },
              });
            } catch (error) {
              showToast(
                error instanceof Error
                  ? error.message
                  : 'Could not update checklist',
                'error',
              );
            }
          }, autoSaveDelayMs);
        },
        onEdit: (task) => {
          navigate(`/tasks/${task.id}/edit`, {
            state: { returnSearch: searchParams.toString() },
          });
        },
        onDelete: (task) => setTaskToDelete(task),
      }),
    [autoSaveDelayMs, navigate, searchParams, showToast, updateMutation, updatingTaskId],
  );

  const table = useReactTable({
    data: filteredTasks,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: { pagination },
    onPaginationChange: (updater) => {
      const nextState =
        typeof updater === 'function' ? updater(pagination) : updater;
      updateQueryParams({
        page: nextState.pageIndex + 1,
        pageSize: nextState.pageSize,
      });
    },
  });

  async function handleConfirmDelete() {
    if (!taskToDelete) return;
    const currentRowsOnPage = table.getRowModel().rows.length;

    try {
      await deleteMutation.mutateAsync(taskToDelete.id);
      showToast(`Deleted "${taskToDelete.title}"`, 'success');
      setTaskToDelete(null);

      if (currentRowsOnPage === 1 && pagination.pageIndex > 0) {
        updateQueryParams({ page: pagination.pageIndex });
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete task',
        'error',
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your tasks, statuses, and due dates.
          </p>
        </div>
        <Button leftIcon={<Plus size={16} />} onClick={() => navigate('/tasks/new')}>
          Add task
        </Button>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5">
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute top-3.5 left-3.5 text-text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search tasks"
              placeholder="Search tasks by title or note..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                if (pageParam !== 1) updateQueryParams({ page: 1 });
              }}
              className="pl-10"
            />
          </div>
          <Select
            aria-label="Filter by status"
            options={filterOptions}
            value={statusFilter}
            onChange={(value) =>
              updateQueryParams({ status: value, page: 1 })
            }
          />
        </div>

        <DataTable
          table={table}
          isLoading={tasksQuery.isLoading}
          errorMessage={
            tasksQuery.isError
              ? `Could not load tasks: ${tasksQuery.error.message}`
              : undefined
          }
          onRetry={() => void tasksQuery.refetch()}
          onRowClick={(task) =>
            navigate(`/tasks/${task.id}`, {
              state: { returnSearch: searchParams.toString() },
            })
          }
          emptyTitle="No tasks match your view"
          emptyDescription="Create a new task or adjust your filters."
          emptyAction={
            <Button
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => navigate('/tasks/new')}
            >
              Add task
            </Button>
          }
        />

        {!tasksQuery.isLoading && !tasksQuery.isError && filteredTasks.length > 0 && (
          <DataTablePagination table={table} />
        )}
      </section>

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete task"
        message={
          taskToDelete
            ? `Delete "${taskToDelete.title}"? This can't be undone.`
            : ''
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}

