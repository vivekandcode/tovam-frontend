import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Circle, Clock, Pencil, Trash2 } from 'lucide-react';
import { Button } from '../../components/common';
import type { Task, TaskStatus } from '../../types/task';

const statusMeta: Record<TaskStatus, { label: string; className: string }> = {
  todo: {
    label: 'To do',
    className: 'bg-surface-hover text-text-secondary border-border',
  },
  in_progress: {
    label: 'In progress',
    className: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300 dark:border-amber-400/20',
  },
  done: {
    label: 'Done',
    className: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300 dark:border-emerald-400/20',
  },
};

function formatDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
}

export interface TaskColumnActions {
  onToggleStatus: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  updatingTaskId?: string | null;
}

export function getTaskColumns({
  onToggleStatus,
  onEdit,
  onDelete,
  updatingTaskId,
}: TaskColumnActions): ColumnDef<Task>[] {
  return [
    {
      id: 'title',
      header: 'Task',
      cell: ({ row }) => {
        const task = row.original;
        const isDone = task.status === 'done';
        return (
          <div className="flex items-start gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onToggleStatus(task)}
              disabled={updatingTaskId === task.id}
              aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
              className={`mt-0.5 !p-1 ${
                isDone ? 'text-emerald-500 dark:text-emerald-400' : 'text-text-muted hover:text-primary-soft'
              }`}
            >
              {isDone ? <CheckCircle2 size={18} /> : <Circle size={18} />}
            </Button>
            <div className="min-w-0">
              <p
                className={`break-words font-medium ${
                  isDone ? 'text-text-muted line-through' : 'text-text'
                }`}
              >
                {task.title}
              </p>
              {task.description && (
                <p className="mt-0.5 line-clamp-2 break-words text-xs text-text-muted">
                  {task.description}
                </p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const meta = statusMeta[row.original.status];
        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.className}`}
          >
            {row.original.status === 'in_progress' && <Clock size={12} aria-hidden="true" />}
            {meta.label}
          </span>
        );
      },
    },
    {
      accessorKey: 'dueAt',
      header: 'Due date',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {formatDate(row.original.dueAt)}
        </span>
      ),
    },
    {
      accessorKey: 'updatedAt',
      header: 'Updated',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-text-muted">
          {formatDate(row.original.updatedAt)}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const task = row.original;
        return (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(task)}
              aria-label={`Edit ${task.title}`}
            >
              <Pencil size={15} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(task)}
              aria-label={`Delete ${task.title}`}
              className="text-text-muted hover:bg-rose-500/10 hover:text-rose-500 dark:hover:text-rose-300"
            >
              <Trash2 size={15} />
            </Button>
          </div>
        );
      },
    },
  ];
}

