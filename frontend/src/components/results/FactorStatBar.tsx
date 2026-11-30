// One scored factor: label and weight on the left, score out of 100 on the right, bar underneath

interface FactorStatBarProps {
  label: string;
  score: number;
  weight: number;
}

// Same pass/fail colours as the money checks, with amber in between
function fillClass(score: number): string {
  if (score >= 70) return "bg-forest-700";
  if (score >= 40) return "bg-[#D9922B]";
  return "bg-error";
}

export default function FactorStatBar({ label, score, weight }: FactorStatBarProps) {
  const rounded = Math.round(score);
  return (
    <div className="rounded-xl bg-white px-4 py-3.5 ring-1 ring-inset ring-forest-line">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[15px] font-semibold text-forest-900">{label}</p>
          <p className="mt-0.5 text-[13px] text-forest-muted">{weight}% of the overall score</p>
        </div>
        <p className="shrink-0 tabular-nums text-forest-900">
          <span className="text-2xl font-medium tracking-[-0.02em]">{rounded}</span>
          <span className="text-sm text-forest-muted"> / 100</span>
        </p>
      </div>
      <div
        role="meter"
        aria-valuenow={rounded}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-forest-line"
      >
        <div className={`h-full rounded-full ${fillClass(score)}`} style={{ width: `${Math.max(score, 1.5)}%` }} />
      </div>
    </div>
  );
}
