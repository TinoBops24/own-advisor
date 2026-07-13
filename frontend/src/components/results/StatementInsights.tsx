// Shows whether statement evidence changed the affordability calculation.

import { ScoringResult, StatementProfile } from "@/lib/api-client";
import { randFormat } from "@/lib/format";
import Badge from "@/components/ui/Badge";

interface Row {
  label: string;
  value: string;
  // Shown under the label to explain how the figure was arrived at.
  hint?: string;
}

function formatDay(iso: string, yearKnown: boolean): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    ...(yearKnown ? { year: "numeric" } : {}),
  });
}

function statementPeriod(profile: StatementProfile): string {
  if (!profile.period_start || !profile.period_end) return "—";
  return `${formatDay(profile.period_start, profile.year_known)} – ${formatDay(
    profile.period_end,
    profile.year_known,
  )}`;
}

// Money out well below what was declared does not mean the answers were
// confirmed: it means this account does not carry all of the spending. Saying
// the statement "agrees" would be false reassurance.
const SHORTFALL_SHARE = 0.85;

function note(profile: StatementProfile, scoring: ScoringResult): string {
  if (profile.truncated) {
    return "Only part of the statement could be read, so it did not change the recommendation.";
  }
  if (profile.complete_months === 0) {
    return `The statement covers ${profile.days_covered} days, which is too short to estimate a typical month. It did not change the recommendation.`;
  }
  if (!profile.reliable) {
    return "Too many transactions were undated to build a reliable monthly picture. The statement did not change the recommendation.";
  }
  if (scoring.statement_adjusted_expenses) {
    return `${randFormat(scoring.unexplained_outflow)} more left the account each month than was declared. It was included in living costs.`;
  }
  const observed = scoring.observed_outflow;
  if (observed !== null && observed < scoring.declared_outflow * SHORTFALL_SHARE) {
    return `Less money left this account each month (${randFormat(observed)}) than you declared (${randFormat(
      scoring.declared_outflow,
    )}), so some of your spending is likely paid from another account. Your declared figures were used.`;
  }
  return "The money leaving this account each month lines up with what you declared, so your answers were used unchanged.";
}

export default function StatementInsights({
  profile,
  scoring,
}: {
  profile: StatementProfile;
  scoring: ScoringResult;
}) {
  const monthly = profile.typical_total_outflow;

  // Spell out what the declared figure is made of: it is the sum of three
  // separate answers, and a reader cannot otherwise tell where it came from.
  const declaredParts = [
    ["living costs", scoring.declared_living_expenses],
    ["debt repayments", scoring.total_monthly_debt],
    ["current housing", scoring.current_housing_cost],
  ]
    .filter(([, amount]) => (amount as number) > 0)
    .map(([label, amount]) => `${randFormat(amount as number)} ${label}`)
    .join("  +  ");

  const rows: Row[] = [
    { label: "Statement period", value: statementPeriod(profile) },
    {
      label: "Coverage",
      value: `${profile.days_covered} days · ${profile.complete_months} full month${profile.complete_months === 1 ? "" : "s"}`,
    },
    monthly !== null
      ? { label: "Money out in a typical month", value: randFormat(monthly) }
      : { label: "Money out over this period", value: randFormat(profile.outflow_in_period) },
    {
      label: "You declared each month",
      value: randFormat(scoring.declared_outflow),
      hint: declaredParts || undefined,
    },
  ];
  if (scoring.unexplained_outflow > 0) {
    rows.push({
      label: "Added to living costs",
      value: randFormat(scoring.unexplained_outflow),
    });
  }

  const status = scoring.statement_adjusted_expenses
    ? { label: "Used in calculation", color: "primary" as const }
    : profile.reliable
      ? { label: "Checked", color: "neutral" as const }
      : { label: "Not used", color: "warning" as const };

  return (
    <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-sm">
      <header className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-lg font-semibold text-on-surface">Statement check</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Whether the uploaded statement changed the monthly calculation.
          </p>
        </div>
        <Badge color={status.color}>{status.label}</Badge>
      </header>
      <div className="border-t border-outline-variant/70 px-5 py-4 sm:px-6">
        <dl>
          {rows.map(({ label, value, hint }, index) => (
            <div
              key={label}
              className={`flex items-start justify-between gap-5 py-3 ${
                index > 0 ? "border-t border-outline-variant/60" : ""
              }`}
            >
              <dt className="text-sm leading-6 text-on-surface-variant">
                {label}
                {hint && (
                  <span className="mt-0.5 block text-xs leading-5 text-on-surface-variant/80">
                    {hint}
                  </span>
                )}
              </dt>
              <dd className="shrink-0 text-right text-sm font-semibold leading-6 text-on-surface">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 border-t border-outline-variant/60 pt-4 text-sm leading-6 text-on-surface-variant">
          {note(profile, scoring)}
        </p>
      </div>
    </section>
  );
}
