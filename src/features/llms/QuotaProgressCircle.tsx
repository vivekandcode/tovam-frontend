export interface QuotaProgressCircleProps {
  percentage: number | null;
  size?: number;
  strokeWidth?: number;
  title?: string;
}

export function QuotaProgressCircle({
  percentage,
  size = 42,
  strokeWidth = 4,
  title,
}: QuotaProgressCircleProps) {
  const isDisabled = percentage === null;
  const clamped = isDisabled ? 0 : Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeClass = isDisabled
    ? 'text-border'
    : clamped > 50
      ? 'text-emerald-500'
      : clamped > 20
        ? 'text-amber-500'
        : 'text-rose-500';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${
        isDisabled ? 'opacity-45' : ''
      }`}
      style={{ width: size, height: size }}
      title={
        title ??
        (isDisabled
          ? 'No quota data provided by this provider'
          : `${clamped}% quota remaining`)
      }
      aria-label={
        isDisabled ? 'Quota unavailable' : `${clamped}% quota remaining`
      }
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border"
        />
        {!isDisabled && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={`transition-all duration-300 ${strokeClass}`}
          />
        )}
      </svg>
      <span className="absolute text-[10px] font-semibold text-text">
        {isDisabled ? '—' : `${clamped}%`}
      </span>
    </div>
  );
}

