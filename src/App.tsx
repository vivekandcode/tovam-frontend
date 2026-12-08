import { useState, type FormEvent } from 'react';
import { Activity, Bell, CheckCircle2, Circle, ListTodo, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useCreateTask, useDeleteTask, useTasks, useUpdateTask } from './features/tasks/useTasks';
import type { Task, TaskStatus } from './types/task';

const statusLabel: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
};

function formatDate(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
}

export default function App() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const tasksQuery = useTasks();
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const deleteMutation = useDeleteTask();

  const tasks = tasksQuery.data ?? [];
  const completed = tasks.filter((task) => task.status === 'done').length;
  const pending = tasks.length - completed;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    await createMutation.mutateAsync({
      title: title.trim(),
      description: description.trim() || undefined,
    });
    setTitle('');
    setDescription('');
  }

  async function toggleTask(task: Task) {
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
    await updateMutation.mutateAsync({ id: task.id, input: { status: nextStatus } });
  }

  return (
    <main className="min-h-screen bg-[#080f1d] text-slate-100">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="mb-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-indigo-500/15 p-3 text-indigo-300"><Sparkles size={24} /></div>
            <div>
              <p className="text-sm font-medium text-indigo-300">PERSONAL WORKSPACE</p>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Your assistant</h1>
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-slate-400" title="Notifications coming in a later milestone">
            <Bell size={20} />
          </div>
        </header>

        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard icon={<ListTodo size={19} />} label="Total tasks" value={tasks.length} />
          <StatCard icon={<Activity size={19} />} label="Pending" value={pending} />
          <StatCard icon={<CheckCircle2 size={19} />} label="Completed" value={completed} />
        </section>

        <section className="mb-7 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-xl shadow-black/10 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Capture a task</h2>
            <p className="mt-1 text-sm text-slate-400">Get it out of your head and into your workspace.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What needs to get done?"
              maxLength={180}
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b1424] px-4 py-3 text-sm outline-none transition placeholder:text-slate-500 focus:border-indigo-400"
            />
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a note (optional)"
              rows={2}
              className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1424] px-4 py-3 text-sm outline-none transition placeholder:text-slate-500 focus:border-indigo-400"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">AI task capture and reminders will be added later.</p>
              <button
                type="submit"
                disabled={!title.trim() || createMutation.isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={17} /> {createMutation.isPending ? 'Adding...' : 'Add task'}
              </button>
            </div>
            {createMutation.isError && <p role="alert" className="text-sm text-rose-300">{createMutation.error.message}</p>}
          </form>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Your tasks</h2>
              <p className="mt-1 text-sm text-slate-400">A simple view of what is on your plate.</p>
            </div>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">{tasks.length} items</span>
          </div>

          {tasksQuery.isLoading && <p className="py-10 text-center text-sm text-slate-400">Loading your tasks...</p>}
          {tasksQuery.isError && (
            <div role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/5 p-4 text-sm text-rose-200">
              Could not load tasks: {tasksQuery.error.message}. Check that the backend is running and the API URL is correct.
              <button onClick={() => void tasksQuery.refetch()} className="ml-2 underline">Try again</button>
            </div>
          )}
          {!tasksQuery.isLoading && !tasksQuery.isError && tasks.length === 0 && (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 w-fit rounded-2xl bg-white/5 p-4 text-slate-400"><ListTodo size={25} /></div>
              <p className="font-medium">Nothing on your list yet</p>
              <p className="mt-1 text-sm text-slate-500">Add your first task above.</p>
            </div>
          )}
          <div className="divide-y divide-white/[0.07]">
            {tasks.map((task) => (
              <article key={task.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                <button
                  onClick={() => void toggleTask(task)}
                  aria-label={task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`}
                  className={`mt-0.5 shrink-0 transition ${task.status === 'done' ? 'text-emerald-400' : 'text-slate-500 hover:text-indigo-300'}`}
                >
                  {task.status === 'done' ? <CheckCircle2 size={21} /> : <Circle size={21} />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`break-words text-sm font-medium ${task.status === 'done' ? 'text-slate-500 line-through' : 'text-slate-100'}`}>{task.title}</p>
                  {task.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-400">{task.description}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="rounded-md bg-white/5 px-2 py-1">{statusLabel[task.status]}</span>
                    {task.dueAt && <span>Due {formatDate(task.dueAt)}</span>}
                  </div>
                </div>
                <button
                  onClick={() => void deleteMutation.mutateAsync(task.id)}
                  disabled={deleteMutation.isPending}
                  aria-label={`Delete ${task.title}`}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300 disabled:opacity-40"
                >
                  <Trash2 size={17} />
                </button>
              </article>
            ))}
          </div>
        </section>
        <footer className="mt-8 text-center text-xs text-slate-600">A small first step toward your personal AI operating system.</footer>
      </div>
    </main>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="mb-3 flex items-center gap-2 text-slate-400">{icon}<span className="text-sm">{label}</span></div>
      <p className="text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
