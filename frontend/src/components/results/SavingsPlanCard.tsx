"use client";
// How long saving takes until buying fits; the slider re-runs the same sum as the backend

import { useState } from "react";
import Card from "@/components/ui/Card";
import { SavingsPlan } from "@/lib/api-client";
import { durationFormat, randFormat, savingsMonths } from "@/lib/format";

const pct = (share: number) => `${Math.round(share * 100)}%`;

function monthYear(monthsFromNow: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() + monthsFromNow);
  return date.toLocaleDateString("en-ZA", { month: "long", year: "numeric" });
}

export default function SavingsPlanCard({
  plan,
  takeHome,
  action,
}: {
  plan: SavingsPlan;
  takeHome: number;
  action?: React.ReactNode;
}) {
  const [share, setShare] = useState(plan.suggested_share);
  const target = plan.target_savings;

  let body: React.ReactNode;
  if (target === null) {
    body = (
      <p className="max-w-prose leading-7 text-on-surface">
        Saving alone won&apos;t get you there. Even with no home loan, this home&apos;s levy, rates and upkeep would
        cost more than you have left each month. A cheaper home, or more room in your monthly budget, would change that.
      </p>
    );
  } else if (plan.monthly_spare <= 0) {
    body = (
      <p className="max-w-prose leading-7 text-on-surface">
        You&apos;d need about <strong>{randFormat(target)}</strong> saved, but after your living costs, debt and
        current housing there&apos;s nothing left over each month to save. Freeing up some money each month comes first.
      </p>
    );
  } else {
    const monthly = plan.monthly_spare * share;
    const months = savingsMonths(plan.current_savings, target, monthly, plan.real_return, plan.max_months);
    const progress = Math.min(plan.current_savings / target, 1);
    body = (
      <div className="max-w-prose space-y-5">
        <div>
          <p className="text-data-lg text-on-surface">
            {months === null ? `More than ${plan.max_months / 12} years` : `About ${durationFormat(months)}`}
          </p>
          <p className="mt-1 leading-7 text-on-surface-variant">
            {months === null
              ? "At this rate, saving takes too long to plan around. Saving more each month, or a cheaper home, would shorten it."
              : `That's around ${monthYear(months)}, when your savings would reach ${randFormat(target)}: enough for the once-off costs and a deposit that makes the monthly costs fit.`}
          </p>
        </div>

        <div>
          <div className="flex justify-between text-sm text-on-surface-variant">
            <span>Saved now: {randFormat(plan.current_savings)}</span>
            <span>Needed: {randFormat(target)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-forest-tint" aria-hidden="true">
            <div className="h-full rounded-full bg-forest-700" style={{ width: pct(progress) }} />
          </div>
        </div>

        <div>
          <label htmlFor="savings-share" className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-on-surface">Save {randFormat(monthly)} a month</span>
            <span className="text-sm text-on-surface-variant">
              {pct(share)} of the {randFormat(plan.monthly_spare)} left after your current housing
              {takeHome > 0 && ` · ${pct(monthly / takeHome)} of take-home pay`}
            </span>
          </label>
          <input
            id="savings-share"
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={share}
            onChange={(e) => setShare(Number(e.target.value))}
            aria-valuetext={`${randFormat(monthly)} a month`}
            className="mt-3 w-full accent-forest-700"
          />
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">
            A common rule of thumb is to save about 20% of take-home pay. Saving everything that&apos;s left leaves no room
            for surprises, so we start at half.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Card
      title="When could you afford to buy?"
      desc="How long saving takes until this home fits your savings and your monthly budget."
      action={action}
    >
      {body}
      <p className="mt-5 max-w-prose text-xs leading-5 text-on-surface-variant">
        An estimate in today&apos;s money, not a promise. We assume your pay, your costs and the home&apos;s price rise
        roughly together, and that your savings earn {pct(plan.real_return)} a year more than inflation. &ldquo;Fits&rdquo;
        means the money works: the once-off costs are covered, the monthly costs leave you something over, and the
        repayment is within what banks usually allow. It isn&apos;t a home-loan approval.
      </p>
    </Card>
  );
}
