import type { QuotaSnapshot } from '../../types/llm';

export interface QuotaMetric {
  key: 'requests' | 'tokens' | 'credits';
  label: string;
  used: number;
  remaining: number;
  limit: number;
  remainingPct: number;
  usedPct: number;
  unit: string;
  resetAt: string | null;
  resetLabel: string | null;
}

export function formatResetCountdown(isoDate: string | null | undefined): string | null {
  if (!isoDate) return null;
  const targetMs = Date.parse(isoDate);
  if (Number.isNaN(targetMs)) return null;

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return 'Resetting now';

  const totalMinutes = Math.ceil(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins}m`);

  return `Resetting in ${parts.join(' ')}`;
}

export function formatDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export function extractQuotaMetrics(
  quota: QuotaSnapshot | null | undefined,
): QuotaMetric[] {
  if (!quota) return [];
  const metrics: QuotaMetric[] = [];

  if (
    quota.limitRequests != null &&
    quota.limitRequests > 0 &&
    quota.remainingRequests != null
  ) {
    const remaining = Math.max(0, quota.remainingRequests);
    const limit = quota.limitRequests;
    const used = Math.max(0, limit - remaining);
    const remainingPct = Math.min(100, Math.max(0, Math.round((remaining / limit) * 100)));
    metrics.push({
      key: 'requests',
      label: 'Requests',
      used,
      remaining,
      limit,
      remainingPct,
      usedPct: 100 - remainingPct,
      unit: 'req',
      resetAt: quota.requestsResetAt ?? null,
      resetLabel: formatResetCountdown(quota.requestsResetAt),
    });
  }

  if (
    quota.limitTokens != null &&
    quota.limitTokens > 0 &&
    quota.remainingTokens != null
  ) {
    const remaining = Math.max(0, quota.remainingTokens);
    const limit = quota.limitTokens;
    const used = Math.max(0, limit - remaining);
    const remainingPct = Math.min(100, Math.max(0, Math.round((remaining / limit) * 100)));
    metrics.push({
      key: 'tokens',
      label: 'Tokens',
      used,
      remaining,
      limit,
      remainingPct,
      usedPct: 100 - remainingPct,
      unit: 'tok',
      resetAt: quota.tokensResetAt ?? null,
      resetLabel: formatResetCountdown(quota.tokensResetAt),
    });
  }

  if (
    quota.creditLimit != null &&
    quota.creditLimit > 0 &&
    quota.creditRemaining != null
  ) {
    const remaining = Math.max(0, quota.creditRemaining);
    const limit = quota.creditLimit;
    const used = Math.max(0, limit - remaining);
    const remainingPct = Math.min(100, Math.max(0, Math.round((remaining / limit) * 100)));
    metrics.push({
      key: 'credits',
      label: 'Credits',
      used,
      remaining,
      limit,
      remainingPct,
      usedPct: 100 - remainingPct,
      unit: 'USD',
      resetAt: null,
      resetLabel: quota.creditReset ? `Resets ${quota.creditReset}` : null,
    });
  }

  return metrics;
}

/**
 * Returns the most constrained remaining percentage across available metrics,
 * or null if the provider did not supply quota data.
 */
export function getPrimaryRemainingPercentage(
  quota: QuotaSnapshot | null | undefined,
): number | null {
  const metrics = extractQuotaMetrics(quota);
  if (metrics.length === 0) return null;
  return Math.min(...metrics.map((m) => m.remainingPct));
}

