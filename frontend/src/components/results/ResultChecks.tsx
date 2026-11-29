// Three plain yes/no checks beside the verdict

import InfoTip from "@/components/ui/InfoTip";
import { QuestionnaireAnswers, ScoringResult } from "@/lib/api-client";
import { randFormat } from "@/lib/format";

type Status = "yes" | "no" | "unknown";

interface Check {
  title: string;
  tip: string;
  status: Status;
  answer: string;
  detail: string;
}

const pct = (share: number) => `${Math.round(share * 100)}%`;

function checks(scoring: ScoringResult, answers: QuestionnaireAnswers): Check[] {
  const costs = scoring.upfront_costs.total;
  const affordability = scoring.bond_affordability;
  const share = affordability.share_of_gross;

  const fhf: Check = {
    title: "First-time buyer subsidy",
    tip: "First Home Finance is a government subsidy that helps first-time buyers with a household income of R3 501 to R22 000 a month pay a deposit or reduce their home loan.",
    status: "unknown",
    answer: "Not checked",
    detail: "We need to know if this is your first home and your household income before tax.",
  };
  if (scoring.first_home_finance_eligible === true) {
    Object.assign(fhf, {
      status: "yes",
      answer: "You may qualify",
      detail: "Ask your bank or the subsidy office how much you could get. We haven't included it in the figures.",
    });
  } else if (scoring.first_home_finance_eligible === false) {
    Object.assign(fhf, {
      status: "no",
      answer: "Not eligible",
      detail:
        answers.first_time_buyer === false
          ? "It's only for people buying their first home."
          : `Your household income is above the ${randFormat(22_000)} a month limit.`,
    });
  }

  return [
    {
      title: "Cash for the costs of buying",
      tip: "Buying comes with once-off costs on top of the deposit, such as lawyers' fees and government fees. They have to be paid in cash before you move in.",
      status: scoring.cash_shortfall > 0 ? "no" : "yes",
      answer: scoring.cash_shortfall > 0 ? "Not yet" : "Covered",
      detail:
        scoring.cash_shortfall > 0
          ? `These costs come to ${randFormat(costs)}. You'd need ${randFormat(scoring.cash_shortfall)} more saved.`
          : `Your savings cover the ${randFormat(costs)} in once-off costs, with ${randFormat(scoring.bond.deposit)} left for your deposit.`,
    },
    {
      title: "Would a bank lend you this much?",
      tip: "Banks usually only approve a home loan if the monthly repayment is no more than about 30% of your income before tax. This is a rule of thumb, not an approval.",
      status: affordability.likely_approval === null ? "unknown" : affordability.likely_approval ? "yes" : "no",
      answer:
        affordability.likely_approval === null ? "Not checked" : affordability.likely_approval ? "Likely" : "Unlikely",
      detail:
        share === null
          ? "We need your household income before tax to check this."
          : `The repayment would take ${pct(share)} of your income before tax. Banks usually allow up to ${pct(affordability.limit_share)}.`,
    },
    fhf,
  ];
}

function StatusIcon({ status }: { status: Status }) {
  if (status === "yes")
    return (
      <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" className="fill-[#1A8F6A]" />
        <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (status === "no")
    return (
      <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" className="fill-error" />
        <path d="M8.5 8.5l7 7m0-7l-7 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg className="h-6 w-6 shrink-0 text-on-surface-variant" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 12h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export default function ResultChecks({
  scoring,
  answers,
}: {
  scoring: ScoringResult;
  answers: QuestionnaireAnswers;
}) {
  return (
    <section
      aria-label="Quick checks"
      className="grid gap-px overflow-hidden rounded-2xl bg-forest-line shadow-[0_2px_4px_rgba(11,38,32,0.05),0_4px_8px_rgba(11,38,32,0.08)] md:grid-cols-3"
    >
      {checks(scoring, answers).map((check) => (
        <div key={check.title} className="flex gap-3 bg-white p-5">
          <StatusIcon status={check.status} />
          <div>
            <p className="flex items-center gap-1.5 text-sm text-on-surface-variant">
              {check.title}
              <InfoTip label={`About: ${check.title}`} tip={check.tip} />
            </p>
            <p className="mt-0.5 text-lg font-semibold text-on-surface">{check.answer}</p>
            <p className="mt-1 text-sm leading-6 text-on-surface-variant">{check.detail}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
