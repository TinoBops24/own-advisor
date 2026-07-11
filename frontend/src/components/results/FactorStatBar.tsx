// Scored-input bar. Colour banding is paired with the visible
// percentage label, so colour is never the only indicator.

interface FactorStatBarProps {
  label: string;
  score: number; // 0-100
}

// Bands per the frontend brief: mint >= 70, amber 40-69, red < 40.
function fillClass(score: number): string {
  if (score >= 70) return "bg-primary";
  if (score >= 40) return "bg-tertiary";
  return "bg-error";
}

export default function FactorStatBar({ label, score }: FactorStatBarProps) {
  const rounded = Math.round(score);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-label-caps uppercase text-on-surface-variant">{label}</span>
        <span className="text-body-lg text-on-surface">{rounded}%</span>
      </div>
      <div
        role="meter"
        aria-valuenow={rounded}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-container-highest"
      >
        <div className={`h-full rounded-full ${fillClass(score)}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}
