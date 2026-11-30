// Verdict hero with the main cash-flow figures

import HeroScale from "@/components/landing/HeroScale";
import InfoTip from "@/components/ui/InfoTip";
import { ScoringResult, Verdict } from "@/lib/api-client";
import { cashPosition, randFormat } from "@/lib/format";

const VERDICT_TITLES: Record<Verdict, string> = {
  buy: "Buy",
  rent: "Rent for now",
  marginal: "Could go either way",
};

function subline(scoring: ScoringResult): string {
  const gap = randFormat(Math.abs(scoring.money_left_difference));
  const rentCheaper = scoring.money_left_difference < 0;
  if (scoring.verdict === "rent") {
    if (scoring.cash_shortfall > 0)
      return "Your savings don't yet cover the once-off costs of buying, so renting makes sense for now.";
    if (scoring.buy_money_left < 0)
      return "Buying would run short each month on these numbers, while renting keeps your budget in the clear.";
    if (!scoring.pays_off_within_stay)
      return rentCheaper
        ? `Renting a similar home leaves you ${gap} more each month, and buying wouldn't pay off before you plan to move.`
        : "Buying costs less each month, but its once-off costs wouldn't pay off before you plan to move.";
    return `Renting a similar home leaves you ${gap} more each month than buying.`;
  }
  if (scoring.verdict === "buy") {
    return "The costs of buying fit your budget, and buying pays off within the time you plan to stay.";
  }
  return "The numbers are close, so both options could work. The details below matter more than the headline.";
}

const CLEAR_CUT: Record<string, string> = {
  low: "Not very",
  moderate: "Fairly",
  "moderate-high": "Quite",
  high: "Very",
};

// Green is reserved for available money; red for a shortfall
function moneyTone(value: number): string {
  return value < 0 ? "text-error" : "text-on-primary-container";
}

export default function RecommendationHero({ scoring }: { scoring: ScoringResult }) {
  // Show the gap as positive only when the better option has room
  const betterOption = Math.max(scoring.buy_money_left, scoring.rent_money_left);
  const figures = [
    {
      label: "Left over each month if you buy",
      value: cashPosition(scoring.buy_money_left),
      tone: moneyTone(scoring.buy_money_left),
    },
    {
      label: "Left over each month if you rent",
      value: cashPosition(scoring.rent_money_left),
      tone: moneyTone(scoring.rent_money_left),
    },
    {
      label:
        scoring.money_left_difference >= 0
          ? "Buying leaves more by"
          : "Renting leaves more by",
      value: randFormat(Math.abs(scoring.money_left_difference)),
      tone: moneyTone(betterOption),
    },
  ];

  return (
    <section
      data-bal=""
      className="recommendation-glass"
    >
      <div className="recommendation-body">
        <div className="bal-read recommendation-copy">
          <p className="recommendation-label">Your recommendation</p>
          <h1 className="recommendation-title mt-2">{VERDICT_TITLES[scoring.verdict]}</h1>
          {/* The composite score lives in "How we calculated this" */}
          <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
            How clear-cut: {CLEAR_CUT[scoring.recommendation_strength]}
            <InfoTip
              label="What does clear-cut mean?"
              tip="How far your result is from a toss-up. If it's not very clear-cut, small changes to your numbers could change the answer."
            />
          </p>
          <p className="mt-3 max-w-prose leading-7 text-on-surface-variant">{subline(scoring)}</p>
        </div>
        <HeroScale
          score={scoring.composite_score}
          verdict={scoring.verdict}
        />
      </div>
      <dl className="recommendation-figures">
        {figures.map((figure) => (
          <div key={figure.label} className="recommendation-figure">
            <dt className="text-sm leading-6 text-on-surface-variant">{figure.label}</dt>
            <dd className={`mt-1 font-mono text-data-md font-semibold ${figure.tone}`}>
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
