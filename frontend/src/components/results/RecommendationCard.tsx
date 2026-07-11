// The verdict card. Marginal gets the amber "consider both" treatment,
// never red - renting is not a failure state.

import { ConfidenceBand, FactorScores, Verdict } from "@/lib/api-client";
import FactorStatBar from "./FactorStatBar";

interface RecommendationCardProps {
  verdict: Verdict;
  compositeScore: number;
  confidenceBand: ConfidenceBand;
  factorScores: FactorScores;
}

const VERDICT_TREATMENT: Record<Verdict, { letter: string; title: string; badge: string }> = {
  buy: { letter: "B", title: "Buy", badge: "bg-primary text-on-primary" },
  rent: { letter: "R", title: "Rent", badge: "bg-inverse-surface text-inverse-on-surface" },
  marginal: { letter: "M", title: "Consider both", badge: "bg-tertiary text-on-tertiary" },
};

const FACTOR_LABELS: [keyof FactorScores, string][] = [
  ["income_stability", "Income stability"],
  ["time_horizon", "Time horizon"],
  ["savings_capacity", "Savings capacity"],
  ["debt_ratio", "Debt ratio"],
  ["risk_appetite", "Risk appetite"],
];

export default function RecommendationCard({
  verdict,
  compositeScore,
  confidenceBand,
  factorScores,
}: RecommendationCardProps) {
  const treatment = VERDICT_TREATMENT[verdict];
  return (
    <section className="rounded-lg bg-surface-container p-6 shadow-card">
      <h2 className="font-mono text-label-caps uppercase text-on-surface-variant">
        Your recommendation
      </h2>
      <div className="mt-4 flex items-center gap-4">
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-md text-headline-md ${treatment.badge}`}
          aria-hidden="true"
        >
          {treatment.letter}
        </span>
        <div>
          <p className="text-data-lg font-sans font-bold text-on-surface">{treatment.title}</p>
          <p className="text-sm text-on-surface-variant">
            score {compositeScore} / 100 · {confidenceBand} confidence
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-4">
        {FACTOR_LABELS.map(([key, label]) => (
          <FactorStatBar key={key} label={label} score={factorScores[key]} />
        ))}
      </div>
    </section>
  );
}
