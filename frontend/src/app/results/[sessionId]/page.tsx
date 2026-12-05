"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle, Sparkles } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { SiteNav } from "@/components/site/Chrome";
import "@/app/glasshouse.css";
import "@/app/results.css";
import BreakEvenChart from "@/components/results/BreakEvenChart";
import FactorStatBar from "@/components/results/FactorStatBar";
import MetricStrip, { Metric, MetricList } from "@/components/results/MetricStrip";
import RecommendationHero from "@/components/results/RecommendationHero";
import ResultChecks from "@/components/results/ResultChecks";
import ResultsChat, { STARTERS } from "@/components/results/ResultsChat";
import SavingsPlanCard from "@/components/results/SavingsPlanCard";
import StatementInsights from "@/components/results/StatementInsights";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Disclosure from "@/components/ui/Disclosure";
import InfoTip from "@/components/ui/InfoTip";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import {
  ExplanationContent,
  FACTOR_LABELS,
  QuestionnaireAnswers,
  ResultsResponse,
  ScoringResult,
  explain,
  getResults,
} from "@/lib/api-client";
import { keepRandsTogether, randFormat, rateFormat } from "@/lib/format";

// 0.05 -> "5%"
const pct = (share: number) => `${Number((share * 100).toFixed(2))}%`;

// Plain-language meanings for the ⓘ tooltips
const TIPS = {
  transferDuty: "A tax paid to SARS when you buy a home. Homes up to R1 210 000 pay none.",
  transferLawyer:
    "The lawyer (conveyancer) who registers the home in your name. We use the Law Society's guideline fees plus VAT; your lawyer may charge differently.",
  bondLawyer:
    "A second lawyer, appointed by the bank, registers your home loan against the property. Also guideline fees plus VAT.",
  lawyerAdmin:
    "ID checks the law requires (FICA), plus postage and admin, on each of the two lawyers' bills. Includes VAT.",
  deeds: "Government fees to record the sale and the loan in the official property register.",
  initiation: "A once-off fee the bank charges to set up your home loan. This is the legal maximum, which most banks charge.",
  savings: "What you told us you could put towards buying, after keeping an emergency fund aside.",
  deposit: "The part of the price you pay yourself. The bank lends you the rest.",
  repayment: "Your monthly home-loan payment, which covers interest and pays off the loan over 20 years.",
  serviceFee: "A monthly admin fee the bank charges on a home loan. This is the legal maximum.",
  levy: "A monthly fee to the body corporate in a complex. It pays for shared areas, security and usually building insurance.",
  rates: "A monthly tax to your municipality, based on the value of the home.",
  upkeep: "Money to set aside for repairs and maintenance, about 1% of the price a year.",
  similarRent: "What a home like this one rents for nearby, as you told us.",
  loan: "The amount you borrow from the bank: the price minus your deposit.",
  prime: "The interest rate banks base home loans on. We use prime; your bank may offer a little more or less.",
};

function debtTenureLabel(scoring: ScoringResult): string {
  const ongoing = scoring.has_ongoing_debt ? ", plus ongoing debt" : "";
  if (scoring.weighted_debt_tenure_months === null)
    return scoring.has_ongoing_debt ? "Ongoing" : "No debt";
  return `About ${Math.round(scoring.weighted_debt_tenure_months)} months${ongoing}`;
}

// Why a buy-leaning score did not become a Buy, in plain words
function heldBackReasons(scoring: ScoringResult, takeHome: number): string[] {
  if (scoring.verdict === "buy" || scoring.composite_score <= 55) return [];
  if (scoring.cash_shortfall > 0 || scoring.buy_money_left < 0) return [];
  const reasons: string[] = [];
  if (scoring.factor_scores.disposable_income < 40)
    reasons.push("Buying would leave less than 40% of your take-home pay for everything else.");
  if (scoring.rent_money_left - scoring.buy_money_left > 0.1 * takeHome)
    reasons.push("Renting a similar home would leave you noticeably more each month.");
  if (!scoring.pays_off_within_stay) reasons.push("Buying wouldn't pay off before you plan to move.");
  return reasons;
}

function paybackSentence(scoring: ScoringResult, plan: number): string {
  const year = scoring.projection.break_even_year;
  if (year === null) return "At these numbers, buying doesn't pull ahead of renting within 30 years.";
  if (year <= plan)
    return `Buying pulls ahead of renting in year ${year}, within the ${plan} years you plan to stay.${
      scoring.verdict === "buy" ? "" : " That alone isn't enough: buying also has to fit your monthly budget and savings."
    }`;
  return `Buying only pulls ahead in year ${year}, after the ${plan} years you plan to stay. If you moved before then, renting would have left you better off.`;
}

// Opens the chat with a question about one section; the tooltip shows the question it will send
function AskButton({ question, onAsk }: { question: string; onAsk: (question: string) => void }) {
  return (
    <AxButton
      className="results-glass-control"
      label="Ask"
      size="sm"
      variant="ghost"
      tooltip={question}
      icon={<MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />}
      onClick={() => onAsk(question)}
    />
  );
}

function Breakdown({
  scoring,
  answers,
  onAsk,
}: {
  scoring: ScoringResult;
  answers: QuestionnaireAnswers;
  onAsk: (question: string) => void;
}) {
  const up = scoring.upfront_costs;
  const own = scoring.ownership_costs;

  const dayOne: Metric[] = [
    { label: "Transfer duty", value: randFormat(up.transfer_duty), tip: TIPS.transferDuty },
    { label: "Transfer lawyer", value: randFormat(up.transfer_attorney_fee), tip: TIPS.transferLawyer },
    ...(up.bond_attorney_fee ? [{ label: "Home loan lawyer", value: randFormat(up.bond_attorney_fee), tip: TIPS.bondLawyer }] : []),
    { label: "ID checks and admin", value: randFormat(up.attorney_disbursements), tip: TIPS.lawyerAdmin },
    { label: "Deeds Office fees", value: randFormat(up.deeds_office_fees), tip: TIPS.deeds },
    ...(up.bank_initiation_fee ? [{ label: "Bank setup fee", value: randFormat(up.bank_initiation_fee), tip: TIPS.initiation }] : []),
    { label: "Once-off costs", value: randFormat(up.total), total: true },
    { label: "Your savings for buying", value: randFormat(answers.liquid_savings), tip: TIPS.savings },
    scoring.cash_shortfall > 0
      ? { label: "Still needed", value: randFormat(scoring.cash_shortfall), total: true }
      : { label: "Left for your deposit", value: randFormat(scoring.bond.deposit), tip: TIPS.deposit, total: true },
  ];

  const buying: Metric[] = [
    { label: "Home loan repayment", value: randFormat(own.bond_repayment), tip: TIPS.repayment },
    ...(own.bank_service_fee ? [{ label: "Bank service fee", value: randFormat(own.bank_service_fee), tip: TIPS.serviceFee }] : []),
    { label: "Levy", value: randFormat(own.levy), tip: TIPS.levy },
    {
      label: "Municipal rates",
      value: randFormat(own.rates),
      tip: TIPS.rates,
      note: own.rates_estimated ? "Our estimate, as you didn't enter them" : undefined,
    },
    { label: "Upkeep", value: randFormat(own.maintenance), tip: TIPS.upkeep },
    { label: "Total if you buy", value: randFormat(own.total), total: true },
  ];
  const renting: Metric[] = [
    {
      label: "Rent for a similar home",
      value: randFormat(scoring.target_rent),
      tip: TIPS.similarRent,
      note: scoring.rent_estimated ? "Our estimate, as you didn't enter it" : undefined,
    },
    { label: "Total if you rent", value: randFormat(scoring.target_rent), total: true },
  ];

  return (
    <div className="grid items-start gap-6 md:grid-cols-2">
      <div data-sec="dayone">
        <MetricStrip
          title="Cash you need on day one"
          desc="Buying has once-off costs on top of the deposit. They come out of your savings first."
          items={dayOne}
          action={<AskButton question={STARTERS[1]} onAsk={onAsk} />}
        />
      </div>
      <div data-sec="monthly">
      <MetricStrip
        title="What it costs each month"
        desc="Housing costs only. Your living costs and debt are the same either way."
        items={buying}
        action={<AskButton question="Why are the monthly costs what they are?" onAsk={onAsk} />}
      >
        <div className="mt-4">
          <MetricList items={renting} />
        </div>
        <p className="py-4 text-sm leading-6 text-on-surface-variant">
          After your living costs ({randFormat(scoring.effective_living_expenses)}) and debt repayments (
          {randFormat(scoring.total_monthly_debt)}), that leaves{" "}
          <strong className="text-on-surface">{randFormat(scoring.buy_money_left)}</strong> a month if you buy and{" "}
          <strong className="text-on-surface">{randFormat(scoring.rent_money_left)}</strong> if you rent.
        </p>
      </MetricStrip>
      </div>
    </div>
  );
}

export default function ResultsPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const { state, dispatch } = useQuestionnaire();
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<ExplanationContent | null>(state.explanation);
  // Seed from context so an explanation carried over from processing keeps its AI label
  const [aiGenerated, setAiGenerated] = useState(state.explanationGenerated);
  // Results chat: open beside the results on wide screens, folded away on phones
  const [chatOpen, setChatOpen] = useState(false);
  const [chatRequest, setChatRequest] = useState<{ id: number; text: string } | null>(null);
  const askAbout = (text: string) => {
    setChatOpen(true);
    setChatRequest((last) => ({ id: (last?.id ?? 0) + 1, text }));
  };

  useEffect(() => {
    setChatOpen(window.matchMedia("(min-width: 64rem)").matches);
  }, []);

  useEffect(() => {
    getResults(sessionId)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [sessionId]);

  // Show fallback copy, but label only generated replies as AI
  useEffect(() => {
    if (explanation === null && data?.scoring)
      explain(sessionId)
        .then((reply) => {
          setExplanation(reply.explanation);
          setAiGenerated(reply.generated);
          dispatch({
            type: "SET_EXPLANATION",
            explanation: reply.explanation,
            generated: reply.generated,
          });
        })
        .catch(() => {});
  }, [explanation, data, sessionId, dispatch]);

  const header = (
    <header className="gh results-header">
      <SiteNav onRetake={data?.scoring ? () => dispatch({ type: "RESET" }) : undefined} />
    </header>
  );

  if (error)
    return (
      <>
        {header}
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-headline-md text-on-surface">This result is not available</h1>
          <p className="mt-3 text-on-surface-variant">{error} Results are kept for 2 hours only.</p>
          <Link href="/" className="mt-6 inline-block">
            <Button className="results-glass-primary">Start a new assessment</Button>
          </Link>
        </main>
      </>
    );
  if (!data)
    return (
      <>
        {header}
        <main className="px-5 py-16 text-center text-on-surface-variant">Loading your result…</main>
      </>
    );
  const scoring = data.scoring;
  if (!scoring)
    return (
      <>
        {header}
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-headline-md text-on-surface">This session has no score yet</h1>
          <Link href="/" className="mt-6 inline-block">
            <Button className="results-glass-primary">Start a new assessment</Button>
          </Link>
        </main>
      </>
    );

  const answers = data.questionnaire;
  const plan = answers.time_horizon_years;
  const purchasePrice = scoring.bond.principal + scoring.bond.deposit;
  const neitherFits = scoring.buy_money_left < 0 && scoring.rent_money_left < 0;
  const heldBack = heldBackReasons(scoring, scoring.declared_income);
  const stress = scoring.rate_stress;

  const loan: Metric[] = [
    { label: "Purchase price", value: randFormat(purchasePrice) },
    { label: "Your deposit", value: randFormat(scoring.bond.deposit), tip: TIPS.deposit },
    { label: "Amount you'd borrow", value: randFormat(scoring.bond.principal), tip: TIPS.loan },
    { label: "Interest rate (prime)", value: rateFormat(scoring.bond.annual_rate), tip: TIPS.prime },
    { label: "Paid back over", value: `${scoring.bond.term_years} years` },
  ];
  const otherNumbers: Metric[] = [
    {
      label: "Monthly debt repayments",
      value: randFormat(scoring.total_monthly_debt),
      note: scoring.debt_from_statement ? "From your bank statement" : "As you told us",
    },
    {
      label: "Monthly living costs",
      value: randFormat(scoring.effective_living_expenses),
      note: scoring.statement_adjusted_expenses ? "Raised to match your bank statement" : "As you told us",
    },
    { label: "Time left on your debts", value: debtTenureLabel(scoring) },
  ];

  return (
    <>
      {header}
      <main className="results-canvas min-h-[calc(100vh-4rem)] py-5 md:py-7">
        <div className="mx-auto flex max-w-[1560px] items-start gap-6 xl:gap-7">
          <div className="mx-auto flex min-w-0 max-w-[1120px] flex-1 flex-col gap-6 pb-24 lg:pb-0">
            <div data-sec="verdict">
              <RecommendationHero scoring={scoring} />
            </div>
            <div data-sec="checks" id="breakdown" className="scroll-mt-6">
              <ResultChecks scoring={scoring} answers={answers} />
            </div>

            {neitherFits && (
              <Banner
                status="warning"
                collapsible={false}
                title="Neither option fits comfortably"
                description="On these numbers both buying and renting leave you short each month. The result shows the less strained option, but the priority is closing the monthly gap before committing to either."
              />
            )}
            {heldBack.length > 0 && (
              <Banner
                status="warning"
                collapsible={false}
                title="Why this isn't a Buy"
                description={
                  <>
                    Most of your answers point towards buying, but the money doesn&apos;t back it up yet:
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {heldBack.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </>
                }
              />
            )}
            {scoring.statement_debt_discrepancy && (
              <Banner
                status="warning"
                collapsible={false}
                title="Your statement shows debt you didn't mention"
                description={`Debit orders that look like debt repayments${
                  scoring.statement_monthly_debt ? ` of about ${randFormat(scoring.statement_monthly_debt)} a month` : ""
                } appear on your statement, but no debt was entered in the questions. We used the statement figure.`}
              />
            )}

            <Card
              title={explanation?.title ?? "What this means"}
              desc={
                aiGenerated ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-forest-700">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Written by AI from the numbers below. AI doesn&apos;t change the result.
                  </span>
                ) : (
                  <span className="text-on-surface-variant">Based on your figures. The AI explanation wasn&apos;t available.</span>
                )
              }
              action={<AskButton question={STARTERS[0]} onAsk={askAbout} />}
            >
              {explanation ? (
                <div className="max-w-prose space-y-4">
                  <p className="leading-7 text-on-surface">{keepRandsTogether(explanation.summary)}</p>
                  {explanation.key_reasons.length > 0 && (
                    <ul className="space-y-2">
                      {explanation.key_reasons.map((reason) => (
                        <li key={reason} className="flex gap-2 leading-7 text-on-surface">
                          <span aria-hidden className="text-on-surface-variant">
                            •
                          </span>
                          <span>{keepRandsTogether(reason)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {explanation.next_step && (
                    <p className="border-t border-forest-line pt-4 text-sm leading-6 text-on-surface-variant">
                      {keepRandsTogether(explanation.next_step)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="leading-7 text-on-surface-variant">Loading the explanation…</p>
              )}
            </Card>

            {scoring.savings_plan && (
              <SavingsPlanCard
                plan={scoring.savings_plan}
                takeHome={scoring.declared_income}
                action={<AskButton question="How long until I could afford to buy?" onAsk={askAbout} />}
              />
            )}

            <Breakdown scoring={scoring} answers={answers} onAsk={askAbout} />

            <div data-sec="payoff">
              <Card
                title="When does buying pay off?"
                desc="Buying has big costs up front, so it can take years to come out ahead of renting."
                action={<AskButton question="When does buying start to pay off, and why?" onAsk={askAbout} />}
              >
                <p className="max-w-prose text-lg font-semibold leading-7 text-on-surface">{paybackSentence(scoring, plan)}</p>
                <p className="mt-2 max-w-prose text-sm leading-6 text-on-surface-variant">
                  The green line is what you&apos;d own if you bought: the home&apos;s value after selling costs, minus what
                  you still owe. The orange line is what you&apos;d have if you rented and invested the money you&apos;d
                  otherwise spend on buying.
                  <InfoTipInline />
                </p>
                <div className="mt-5">
                  <BreakEvenChart
                    buy={scoring.projection.buy}
                    rent={scoring.projection.rent}
                    plan={plan}
                    breakEven={scoring.projection.break_even_year}
                  />
                </div>
                <p className="mt-4 max-w-prose text-xs leading-5 text-on-surface-variant">
                  These are assumptions, not predictions: home prices rise {pct(scoring.projection.house_price_growth)} a
                  year, rents {pct(scoring.projection.rent_growth)}, and invested savings earn{" "}
                  {pct(scoring.projection.investment_return)}. Selling costs are{" "}
                  {pct(scoring.projection.selling_costs_share)} of the price.{" "}
                  <Link href="/methodology" className="font-semibold text-forest-700 underline">
                    How we work this out
                  </Link>
                </p>
              </Card>
            </div>

            <div className="grid items-start gap-6 md:grid-cols-2">
              <div data-sec="rates">
                <Card
                  title="If interest rates go up"
                  desc="Home-loan rates change over the years."
                  action={<AskButton question={STARTERS[2]} onAsk={askAbout} />}
                >
                  <p className="max-w-prose leading-7 text-on-surface">
                    If the prime rate rose by 2 percentage points, to {rateFormat(stress.annual_rate)}, your repayment would
                    go from {randFormat(scoring.bond.monthly_payment)} to{" "}
                    <strong>{randFormat(stress.monthly_payment)}</strong>: {randFormat(stress.increase)} more a month.
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-on-surface-variant">
                    What is the prime rate?
                    <InfoTip label="What is the prime rate?" tip={TIPS.prime} />
                  </p>
                </Card>
              </div>
              <div data-sec="loan">
                <MetricStrip
                  title="Your home loan"
                  items={loan}
                  action={<AskButton question="How is my home loan worked out?" onAsk={askAbout} />}
                />
              </div>
            </div>

            <div data-sec="factors">
              <Disclosure summary="How we weighed it up" desc="The four things behind your result, each scored out of 100.">
                <div className="grid gap-3 md:grid-cols-2">
                  {FACTOR_LABELS.map(([key, label, weight]) => (
                    <FactorStatBar key={key} label={label} score={scoring.factor_scores[key]} weight={weight} />
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap items-start justify-between gap-3 border-t border-forest-line pt-4">
                  <p className="max-w-prose text-sm leading-6 text-forest-muted">
                    Together they give an overall score of{" "}
                    <strong className="font-semibold tabular-nums text-forest-900">{scoring.composite_score} out of 100</strong>. Over 55 leans towards
                    buying and under 45 towards renting. A buying score still has to pass the money checks above.{" "}
                    <Link href="/methodology" className="font-semibold text-forest-700 underline">
                      Read the full method
                    </Link>
                  </p>
                  <AskButton question={STARTERS[3]} onAsk={askAbout} />
                </div>
              </Disclosure>
            </div>

            {data.statement_profile && <StatementInsights profile={data.statement_profile} scoring={scoring} />}

            <Disclosure summary="Other numbers we used">
              <MetricList items={otherNumbers} />
            </Disclosure>
          </div>

          <ResultsChat sessionId={sessionId} open={chatOpen} onOpenChange={setChatOpen} request={chatRequest} />
        </div>
      </main>
    </>
  );
}

// Explains the two lines' building blocks for anyone unsure what equity means
function InfoTipInline() {
  return (
    <span className="ml-1 inline-flex align-middle">
      <InfoTip
        label="What does what you'd own mean?"
        tip="If you sold the home, this is roughly what you'd walk away with after paying off the loan and the selling costs. People call it equity."
      />
    </span>
  );
}
