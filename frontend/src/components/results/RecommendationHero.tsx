// Verdict hero with the main cash-flow figures

import HeroScale from "@/components/landing/HeroScale";
import Badge from "@/components/ui/Badge";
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
      className="relative overflow-hidden rounded-[24px] bg-white shadow-[0_2px_4px_rgba(11,38,32,0.05),0_4px_8px_rgba(11,38,32,0.08)]"
    >
      <div className="flex flex-wrap items-center gap-x-10 gap-y-4 p-6 sm:p-8">
        <div className="bal-read min-w-0 flex-[1_1_320px]">
          <p className="text-[15px] font-semibold text-forest-700">Your recommendation</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-[56px] font-extrabold leading-none tracking-[-0.035em] text-forest-ink">
              {VERDICT_TITLES[scoring.verdict]}
            </h1>
            {scoring.verdict === "marginal" && <Badge color="warning">Close call</Badge>}
          </div>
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
          className="min-w-0 max-w-[420px] flex-[1_1_300px]"
        />
      </div>
      <dl className="grid gap-px border-t border-forest-line bg-forest-line sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.label} className="bg-white px-6 py-4">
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
