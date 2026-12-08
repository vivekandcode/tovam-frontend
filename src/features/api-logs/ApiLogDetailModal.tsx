import { Button, ErrorState, Modal, Spinner } from '../../components/common';
import { useApiLog } from './useApiLogs';

export interface ApiLogDetailModalProps {
  logId: string | null;
  onClose: () => void;
}

function JsonBlock({ label, data }: { label: string; data: unknown }) {
  if (!data) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
        {label}
      </p>
      <pre className="max-h-52 overflow-auto rounded-xl border border-border bg-surface-input p-3 font-mono text-xs text-text-secondary">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

export function ApiLogDetailModal({ logId, onClose }: ApiLogDetailModalProps) {
  const logQuery = useApiLog(logId);
  const log = logQuery.data;

  return (
    <Modal
      open={Boolean(logId)}
      onClose={onClose}
      title="API Log Details"
      description={log ? `${log.method} ${log.endpoint}` : undefined}
      size="xl"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
        {logQuery.isLoading && <Spinner label="Loading log details..." />}
        {logQuery.isError && (
          <ErrorState
            message={logQuery.error.message}
            onRetry={() => void logQuery.refetch()}
          />
        )}

        {log && (
          <>
            <div className="grid gap-3 rounded-xl border border-border bg-surface-hover p-3.5 text-xs sm:grid-cols-4">
              <div>
                <p className="text-text-muted">Provider</p>
                <p className="mt-0.5 font-medium text-text">{log.provider}</p>
              </div>
              <div>
                <p className="text-text-muted">Model</p>
                <p className="mt-0.5 font-mono font-medium text-text">
                  {log.model || '—'}
                </p>
              </div>
              <div>
                <p className="text-text-muted">Status</p>
                <p className="mt-0.5 font-medium text-text">
                  {log.responseStatus ?? (log.isSuccess ? 'OK' : 'Error')}
                </p>
              </div>
              <div>
                <p className="text-text-muted">Duration</p>
                <p className="mt-0.5 font-medium text-text">
                  {log.durationMs !== null ? `${log.durationMs} ms` : '—'}
                </p>
              </div>
            </div>

            {log.errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-200"
              >
                {log.errorMessage}
              </div>
            )}

            <JsonBlock label="Request Headers" data={log.requestHeaders} />
            <JsonBlock label="Request Body" data={log.requestBody} />
            <JsonBlock label="Response Headers" data={log.responseHeaders} />
            <JsonBlock label="Response Body" data={log.responseBody} />
          </>
        )}
      </div>
    </Modal>
  );
}

