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

export default function RecommendationHero({ scoring }: { scoring: ScoringResult }) {
  // Show the gap as positive only when the better option has room
  const betterOption = Math.max(scoring.buy_money_left, scoring.rent_money_left);
  const figures = [
    {
      label: "Left over each month if you buy",
      value: cashPosition(scoring.buy_money_left),
      shortfall: scoring.buy_money_left < 0,
    },
    {
      label: "Left over each month if you rent",
      value: cashPosition(scoring.rent_money_left),
      shortfall: scoring.rent_money_left < 0,
    },
    {
      label:
        scoring.money_left_difference >= 0
          ? "Buying leaves more by"
          : "Renting leaves more by",
      value: randFormat(Math.abs(scoring.money_left_difference)),
      shortfall: betterOption < 0,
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
          <h1 className="recommendation-title mt-3" data-verdict={scoring.verdict}>{VERDICT_TITLES[scoring.verdict]}</h1>
          <p className="recommendation-strength mt-4 flex items-center gap-1.5">
            How clear-cut: {CLEAR_CUT[scoring.recommendation_strength]}
            <InfoTip
              label="What does clear-cut mean?"
              tip="How far your result is from a toss-up. If it's not very clear-cut, small changes to your numbers could change the answer."
            />
          </p>
          <p className="recommendation-summary mt-4 leading-7">{subline(scoring)}</p>
        </div>
        <HeroScale
          score={scoring.composite_score}
          verdict={scoring.verdict}
        />
        <p className="recommendation-score">
          <span>Overall score</span>
          <strong>{scoring.composite_score}</strong> / 100
        </p>
      </div>
      <dl className="recommendation-figures">
        {figures.map((figure) => (
          <div key={figure.label} className="recommendation-figure">
            <dt className="text-sm leading-6">
              {figure.label}
            </dt>
            <dd className="recommendation-value" data-shortfall={figure.shortfall}>
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
