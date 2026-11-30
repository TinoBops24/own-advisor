// Verdict hero with the main cash-flow figures

import HeroScale from "@/components/landing/HeroScale";
import InfoTip from "@/components/ui/InfoTip";
import { RecommendationStrength, ScoringResult, Verdict } from "@/lib/api-client";
import { cashPosition, randFormat } from "@/lib/format";

const VERDICT_TITLES: Record<Verdict, string> = {
  buy: "Buy",
  rent: "Rent for now",
  marginal: "Could go either way",
};

// Score bands from the method: over 55 leans buy, under 45 leans rent
const BUY_THRESHOLD = 55;
const RENT_THRESHOLD = 45;

// Monthly money left, as a share of take-home pay, below which we warn
const VERY_TIGHT_SHARE = 0.05;
const TIGHT_SHARE = 0.15;

function rentReason(scoring: ScoringResult): string {
  const gap = randFormat(Math.abs(scoring.money_left_difference));
  if (scoring.cash_shortfall > 0)
    return "Your savings don't yet cover the once-off costs of buying, so renting makes sense for now.";
  if (scoring.buy_money_left < 0)
    return "Buying would run short each month on these numbers, while renting keeps your budget in the clear.";
  if (scoring.affordability_gated)
    return `Buying would leave you only ${randFormat(scoring.buy_money_left)} a month, against ${randFormat(
      scoring.rent_money_left,
    )} if you rent, so we recommend renting.`;
  if (!scoring.pays_off_within_stay)
    return scoring.money_left_difference < 0
      ? `Renting a similar home leaves you ${gap} more each month, and buying wouldn't pay off before you plan to move.`
      : "Buying costs less each month, but its once-off costs wouldn't pay off before you plan to move.";
  return `Renting a similar home leaves you ${gap} more each month than buying.`;
}

function subline(scoring: ScoringResult): string {
  if (scoring.verdict === "buy")
    return "The costs of buying fit your budget, and buying pays off within the time you plan to stay.";
  if (scoring.verdict === "marginal")
    return "The numbers are close, so both options could work. The details below matter more than the headline.";
  // The score alone would not say Rent: say plainly that the money checks decided it
  const score = scoring.composite_score;
  if (score < RENT_THRESHOLD) return rentReason(scoring);
  const band = score > BUY_THRESHOLD ? "leans towards buying" : "is too close to call";
  return `On its own, your score of ${score} ${band}, but the money decides it. ${rentReason(scoring)}`;
}

const CLARITY: Record<RecommendationStrength, string> = {
  low: "Close call",
  moderate: "Fairly clear result",
  "moderate-high": "Clear result",
  high: "Very clear result",
};

function tightness(left: number, takeHome: number): { tone?: "tight"; note?: string } {
  if (left < 0 || takeHome <= 0) return {};
  if (left < VERY_TIGHT_SHARE * takeHome)
    return { tone: "tight", note: "Very tight: one unexpected cost could put you in the red." };
  if (left < TIGHT_SHARE * takeHome) return { tone: "tight", note: "Tight: little room for unexpected costs." };
  return {};
}

export default function RecommendationHero({ scoring }: { scoring: ScoringResult }) {
  // Show the gap as positive only when the better option has room
  const betterOption = Math.max(scoring.buy_money_left, scoring.rent_money_left);
  const figures = [
    {
      label: "Left over each month if you buy",
      value: cashPosition(scoring.buy_money_left),
      shortfall: scoring.buy_money_left < 0,
      ...tightness(scoring.buy_money_left, scoring.declared_income),
    },
    {
      label: "Left over each month if you rent",
      value: cashPosition(scoring.rent_money_left),
      shortfall: scoring.rent_money_left < 0,
      ...tightness(scoring.rent_money_left, scoring.declared_income),
    },
    {
      label: scoring.money_left_difference >= 0 ? "Buying leaves more by" : "Renting leaves more by",
      value: randFormat(Math.abs(scoring.money_left_difference)),
      shortfall: betterOption < 0,
    },
  ];

  return (
    <section data-bal="" className="recommendation-glass">
      <div className="recommendation-body">
        <div className="bal-read recommendation-copy">
          <p className="recommendation-label">Your recommendation</p>
          <h1 className="recommendation-title mt-3" data-verdict={scoring.verdict}>
            {VERDICT_TITLES[scoring.verdict]}
          </h1>
          <p className="recommendation-strength mt-4 flex items-center gap-1.5">
            {CLARITY[scoring.recommendation_strength]}
            <InfoTip
              label="What does this mean?"
              tip="How far your result is from a toss-up. With a close call, small changes to your numbers could change the answer."
            />
          </p>
          <p className="recommendation-summary mt-4 leading-7">{subline(scoring)}</p>
          <a href="#breakdown" className="recommendation-next mt-4 inline-block">
            See how we worked it out ↓
          </a>
        </div>
        <HeroScale
          score={scoring.composite_score}
          verdict={scoring.verdict}
          strength={scoring.recommendation_strength}
        />
        <p className="recommendation-score">
          <span>Overall score</span>
          <strong>{scoring.composite_score}</strong> / 100
        </p>
      </div>
      <dl className="recommendation-figures">
        {figures.map((figure) => (
          <div key={figure.label} className="recommendation-figure">
            <dt className="text-sm leading-6">{figure.label}</dt>
            <dd
              className="recommendation-value"
              data-shortfall={figure.shortfall}
              data-tight={"tone" in figure && figure.tone === "tight"}
            >
              {figure.value}
            </dd>
            {"note" in figure && figure.note && <dd className="recommendation-note">{figure.note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}
