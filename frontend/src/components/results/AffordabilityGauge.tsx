// Donut gauge per DESIGN.md: grey track, mint progress, rounded caps,
// number in the centre so colour never stands alone.

interface AffordabilityGaugeProps {
  score: number; // 0-100
}

const RADIUS = 52;
const STROKE = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function AffordabilityGauge({ score }: AffordabilityGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const filled = (clamped / 100) * CIRCUMFERENCE;

  return (
    <div className="relative mx-auto h-40 w-40" role="img" aria-label={`Affordability ${Math.round(clamped)} percent`}>
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle
          cx="64"
          cy="64"
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-outline-variant"
        />
        <circle
          cx="64"
          cy="64"
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          className="stroke-primary"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-data-lg text-on-surface">{Math.round(clamped)}</span>
        <span className="text-body-lg text-on-surface-variant">%</span>
      </div>
    </div>
  );
}
