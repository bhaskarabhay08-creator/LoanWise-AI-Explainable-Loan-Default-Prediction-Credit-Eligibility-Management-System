interface RingGaugeProps {
  value: number; // 0..max
  max?: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
  strokeWidth?: number;
  displayValue?: string;
}

export function RingGauge({
  value,
  max = 100,
  label,
  sublabel,
  color = '#15803D',
  size = 152,
  strokeWidth = 13,
  displayValue,
}: RingGaugeProps) {
  const clamped = Math.min(max, Math.max(0, value));
  const pct = clamped / max;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="text-[28px] font-bold tracking-tight text-[#0F1F33] tabular-nums font-mono leading-none">
          {displayValue ?? `${Math.round(pct * 100)}%`}
        </span>
        <span className="mt-1.5 text-[11px] font-medium text-slate-600 leading-tight">{label}</span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] text-slate-500 leading-tight">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

/**
 * Semicircular credit score gauge (300 - 900)
 */
export function CreditScoreGauge({ score }: { score: number }) {
  const min = 300;
  const max = 900;
  const clamped = Math.min(max, Math.max(min, score));
  const ratio = (clamped - min) / (max - min);
  // Semi-circle arc length
  const r = 82;
  const halfCirc = Math.PI * r;
  const offset = halfCirc * (1 - ratio);

  let strokeColor = '#15803D';
  let tier = 'Excellent';
  if (clamped < 650) {
    strokeColor = '#B91C1C';
    tier = 'Needs Improvement';
  } else if (clamped < 720) {
    strokeColor = '#B45309';
    tier = 'Fair';
  } else if (clamped < 780) {
    strokeColor = '#3267A8';
    tier = 'Good';
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-[220px] h-[126px] flex items-end justify-center">
        <svg viewBox="0 0 200 112" className="w-full h-full overflow-visible" aria-hidden="true">
          <path
            d="M 18 100 A 82 82 0 0 1 182 100"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M 18 100 A 82 82 0 0 1 182 100"
            fill="none"
            stroke={strokeColor}
            strokeWidth="15"
            strokeLinecap="round"
            strokeDasharray={halfCirc}
            strokeDashoffset={offset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute bottom-1 flex flex-col items-center text-center">
          <span className="text-[36px] font-bold tracking-tight text-[#0F1F33] font-mono tabular-nums leading-none">
            {Math.round(clamped)}
          </span>
          <span className="text-xs font-medium text-slate-500 mt-1">out of 900 · {tier}</span>
        </div>
      </div>
      <div className="w-[200px] flex justify-between text-[11px] font-mono text-slate-400 mt-2">
        <span>300</span>
        <span>600</span>
        <span>750</span>
        <span>900</span>
      </div>
    </div>
  );
}
