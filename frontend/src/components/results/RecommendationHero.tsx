// Full-width verdict hero: the recommendation and the three cash-flow figures
// that determine it; factor scores live in "How we calculated this"

import Badge from "@/components/ui/Badge";
import { ScoringResult, Verdict } from "@/lib/api-client";
import { cashPosition, randFormat } from "@/lib/format";

const VERDICT_TITLES: Record<Verdict, string> = {
  buy: "Buy",
  rent: "Rent for now",
  marginal: "Could go either way",
};

function subline(scoring: ScoringResult): string {
  const gap = randFormat(Math.abs(scoring.money_left_difference));
  if (scoring.verdict === "rent") {
    return scoring.buy_money_left < 0
      ? "Buying would run short each month on these numbers, while renting keeps your budget in the clear."
      : `Renting leaves your monthly budget ${gap} more breathing room than buying right now.`;
  }
  if (scoring.verdict === "buy") {
    return "The monthly costs of buying fit inside your budget, so you can build equity without stretching.";
  }
  return "The numbers are close enough that both options are workable — the detail below matters more than the verdict.";
}

// Green is reserved for available money; red for a shortfall
function moneyTone(value: number): string {
  return value < 0 ? "text-error" : "text-on-primary-container";
}

export default function RecommendationHero({ scoring }: { scoring: ScoringResult }) {
  // The gap is extra breathing room, so it reads green; unless even the better
  // option runs short, where "more" is only "less bad"
  const betterOption = Math.max(scoring.buy_money_left, scoring.rent_money_left);
  const figures = [
    {
      label: "If buying, each month",
      value: cashPosition(scoring.buy_money_left),
      tone: moneyTone(scoring.buy_money_left),
    },
    {
      label: "If renting, each month",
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
    <section className="relative overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-sm">
      <div className="relative p-6 sm:p-8">
        {/* Soft mint bloom top-right, bleeding off the card edge behind the copy*/}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/30 blur-3xl"
        />
        <div className="relative">
          <p className="font-mono text-label-caps uppercase text-on-primary-container">
            Your recommendation
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-display-lg-mobile text-on-surface">
              {VERDICT_TITLES[scoring.verdict]}
            </h1>
            {scoring.verdict === "marginal" && <Badge color="warning">Close call</Badge>}
          </div>
          {/* Headline number only; the factor breakdown lives in "How we calculated this" */}
          <p className="mt-1 text-sm text-on-surface-variant">
            score {Math.round(scoring.composite_score)} / 100 ·{" "}
            {scoring.recommendation_strength} recommendation strength
          </p>
          <p className="mt-3 max-w-prose leading-7 text-on-surface-variant">{subline(scoring)}</p>
        </div>
      </div>
      <dl className="grid gap-px border-t border-outline-variant/70 bg-outline-variant/40 sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.label} className="bg-surface px-6 py-4">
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
