import { Button, Modal } from '../../components/common';
import type { LlmConfig } from '../../types/llm';
import { extractQuotaMetrics, formatDateTime } from './quota.utils';

export interface LlmDetailModalProps {
  llm: LlmConfig | null;
  onClose: () => void;
}

export function LlmDetailModal({ llm, onClose }: LlmDetailModalProps) {
  const metrics = extractQuotaMetrics(llm?.quotaSnapshot);
  const hasUsageData = metrics.length > 0;

  return (
    <Modal
      open={Boolean(llm)}
      onClose={onClose}
      title={llm?.displayName || llm?.label || llm?.model || 'LLM Details'}
      description={llm ? `${llm.provider} · ${llm.model}` : undefined}
      size="lg"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {llm && (
        <div className="space-y-5">
          {/* Metadata summary */}
          <div className="grid gap-3 rounded-xl border border-border bg-surface-hover p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-text-muted">Provider</p>
              <p className="mt-0.5 font-medium text-text">{llm.provider}</p>
            </div>
            <div>
              <p className="text-text-muted">Model</p>
              <p className="mt-0.5 font-mono font-medium text-text">{llm.model}</p>
            </div>
            <div>
              <p className="text-text-muted">API Format</p>
              <p className="mt-0.5 font-medium text-text">{llm.apiFormat}</p>
            </div>
            <div>
              <p className="text-text-muted">Credential</p>
              <p className="mt-0.5 font-mono font-medium text-text">{llm.keyHint}</p>
            </div>
            <div>
              <p className="text-text-muted">Status</p>
              <p className="mt-0.5 font-medium text-text">
                {llm.isActive ? 'Active' : 'Inactive'}
              </p>
            </div>
            <div>
              <p className="text-text-muted">Last Used</p>
              <p className="mt-0.5 font-medium text-text">
                {formatDateTime(llm.lastUsedAt) ?? 'Never'}
              </p>
            </div>
          </div>

          {/* Usage & Quota Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-text">
                Usage &amp; Quota
              </h3>
              {llm.quotaUpdatedAt && (
                <span className="text-xs text-text-muted">
                  Last checked: {formatDateTime(llm.quotaUpdatedAt)}
                </span>
              )}
            </div>

            {!hasUsageData ? (
              <div className="rounded-xl border border-border bg-surface-hover px-4 py-5 text-center text-sm text-text-muted">
                No usage data provided by this provider.
              </div>
            ) : (
              <div className="space-y-4">
                {metrics.map((metric) => {
                  const barColor =
                    metric.remainingPct > 50
                      ? 'bg-emerald-500'
                      : metric.remainingPct > 20
                        ? 'bg-amber-500'
                        : 'bg-rose-500';

                  const usedText =
                    metric.unit === 'USD'
                      ? `$${metric.used.toFixed(2)} / $${metric.limit.toFixed(2)}`
                      : `${metric.used.toLocaleString()} / ${metric.limit.toLocaleString()} ${metric.unit}`;

                  return (
                    <div
                      key={metric.key}
                      className="space-y-2 rounded-xl border border-border bg-surface-input p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-text">
                          {metric.label}
                        </span>
                        <span className="text-text-secondary">
                          {usedText} used ·{' '}
                          <strong className="text-text">
                            {metric.remainingPct}% remaining
                          </strong>
                        </span>
                      </div>

                      {/* Rounded progress bar */}
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-hover">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${metric.usedPct}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-muted">
                        <span>
                          {metric.resetLabel ?? 'Reset schedule not provided'}
                        </span>
                        {metric.resetAt && (
                          <span>Next reset: {formatDateTime(metric.resetAt)}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

