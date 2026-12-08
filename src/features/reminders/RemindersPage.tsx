import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { EmptyState, ErrorState, Spinner } from '../../components/common';
import {
  getReminders,
  isRemindersConfigured,
  reminderKeys,
} from './reminders.api';

export function RemindersPage() {
  const remindersQuery = useQuery({
    queryKey: reminderKeys.all,
    queryFn: getReminders,
    enabled: isRemindersConfigured,
  });

  const reminders = remindersQuery.data ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reminders</h1>
        <p className="mt-1 text-sm text-text-muted">
          Scheduled alerts and upcoming due-date notifications.
        </p>
      </div>

      {!isRemindersConfigured && (
        <div
          role="status"
          className="rounded-xl border border-primary-hover/20 bg-primary/10 p-4 text-sm text-primary-subtle"
        >
          Reminders backend URL is currently empty because the endpoint has not been
          created yet. Configure <code>REMINDERS_URL</code> in{' '}
          <code>src/features/reminders/reminders.api.ts</code> when ready.
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface-card p-5 sm:p-6">
        {remindersQuery.isLoading && <Spinner label="Loading reminders..." />}
        {remindersQuery.isError && (
          <ErrorState
            message={`Could not load reminders: ${remindersQuery.error.message}`}
            onRetry={() => void remindersQuery.refetch()}
          />
        )}
        {!remindersQuery.isLoading &&
          !remindersQuery.isError &&
          reminders.length === 0 && (
            <EmptyState
              icon={<Bell size={24} />}
              title="No reminders yet"
              description="Reminders will appear here once the reminders API is connected."
            />
          )}
      </section>
    </div>
  );
}

