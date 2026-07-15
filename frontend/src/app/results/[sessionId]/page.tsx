"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import AppHeader from "@/components/layout/AppHeader";
import FactorStatBar from "@/components/results/FactorStatBar";
import MetricStrip, { Metric, MetricList } from "@/components/results/MetricStrip";
import RecommendationHero from "@/components/results/RecommendationHero";
import StatementInsights from "@/components/results/StatementInsights";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Disclosure from "@/components/ui/Disclosure";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import {
  ExplanationContent,
  FactorScores,
  ResultsResponse,
  ScoringResult,
  explain,
  getResults,
} from "@/lib/api-client";
import { randFormat } from "@/lib/format";

// Weights mirror the backend's WEIGHTS in app/config.py
const FACTOR_LABELS: [keyof FactorScores, string, number][] = [
  ["disposable_income", "Disposable income", 40],
  ["time_horizon", "Time horizon", 25],
  ["job_city_stability", "Job & city stability", 25],
  ["risk_appetite", "Risk appetite", 10],
];

function debtTenureLabel(scoring: ScoringResult): string {
  const ongoing = scoring.has_ongoing_debt ? " + ongoing debt" : "";
  if (scoring.weighted_debt_tenure_months === null)
    return scoring.has_ongoing_debt ? "Ongoing" : "No debt";
  return `${scoring.debt_tenure_classification} · ${Math.round(scoring.weighted_debt_tenure_months)} months${ongoing}`;
}

export default function ResultsPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const { state, dispatch } = useQuestionnaire();
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<ExplanationContent | null>(state.explanation);
  // Seed from context so an explanation carried over from processing keeps its AI label
  const [aiGenerated, setAiGenerated] = useState(state.explanationGenerated);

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

  if (error)
    return (
      <>
        <AppHeader />
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-headline-md text-on-surface">This result is not available</h1>
          <p className="mt-3 text-on-surface-variant">{error} Results are kept for 2 hours only.</p>
          <Link href="/" className="mt-6 inline-block">
            <Button>Start a new assessment</Button>
          </Link>
        </main>
      </>
    );
  if (!data)
    return (
      <>
        <AppHeader />
        <main className="px-5 py-16 text-center text-on-surface-variant">Loading your result…</main>
      </>
    );
  const scoring = data.scoring;
  if (!scoring)
    return (
      <>
        <AppHeader />
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-headline-md text-on-surface">This session has no score yet</h1>
          <Link href="/" className="mt-6 inline-block">
            <Button>Start a new assessment</Button>
          </Link>
        </main>
      </>
    );

  const purchasePrice = scoring.bond.principal + scoring.bond.deposit;
  // Main affordability figures
  const keyFigures: Metric[] = [
    { label: "Purchase price", value: randFormat(purchasePrice) },
    { label: "Deposit", value: randFormat(scoring.bond.deposit) },
    { label: "Monthly bond repayment", value: randFormat(scoring.bond.monthly_payment) },
    { label: "Interest rate", value: `${scoring.bond.annual_rate}%` },
    { label: "Monthly maintenance provision", value: randFormat(scoring.maintenance_provision) },
  ];

  // Details stay in the full calculation
  const fullCalculation: Metric[] = [
    { label: "Bond amount (price less deposit)", value: randFormat(scoring.bond.principal) },
    { label: "Term", value: `${scoring.bond.term_years} years` },
    {
      label: `Monthly debt (${scoring.debt_from_statement ? "statement" : "declared"})`,
      value: randFormat(scoring.total_monthly_debt),
    },
    {
      label: `Monthly living costs (${scoring.statement_adjusted_expenses ? "statement" : "declared"})`,
      value: randFormat(scoring.effective_living_expenses),
    },
    { label: "Debt tenure", value: debtTenureLabel(scoring) },
  ];

  const neitherFits = scoring.buy_money_left < 0 && scoring.rent_money_left < 0;

  return (
    <>
      <AppHeader
        action={
          <Link
            href="/assessment/1"
            onClick={() => dispatch({ type: "RESET" })}
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:opacity-90"
          >
            Retake assessment
          </Link>
        }
      />
      <main className="min-h-[calc(100vh-4rem)] bg-surface-dim px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          <RecommendationHero scoring={scoring} />
          {neitherFits && (
            <Alert variant="warning" title="Neither option fits comfortably">
              On these numbers both buying and renting leave you short each month. The verdict
              shows the less strained option, but the priority is closing the monthly gap before
              committing to either.
            </Alert>
          )}
          {scoring.affordability_gated && (
            <Alert variant="warning" title="Affordability shaped this verdict">
              {scoring.verdict === "rent"
                ? "Low disposable income and a materially cheaper rent were decisive here, so the recommendation is rent rather than a closer call."
                : "Other factors favoured buying, but buying is not clearly affordable on these numbers, so the recommendation was held back from a buy."}
            </Alert>
          )}
          {scoring.statement_debt_discrepancy && (
            <Alert variant="warning" title="The statement shows debt that was not declared">
              Debit orders that look like debt repayments
              {scoring.statement_monthly_debt
                ? ` of about ${randFormat(scoring.statement_monthly_debt)} a month`
                : ""}{" "}
              appear on the statement, but no debt was declared in the questionnaire. The
              statement figure was used in the calculation.
            </Alert>
          )}
          <div className="grid items-start gap-6 md:grid-cols-12">
            <div className="flex flex-col gap-6 md:col-span-7">
              <Card
                title={explanation?.title ?? "What this means"}
                desc={
                  aiGenerated ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-on-primary-container">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      AI-assisted explanation
                    </span>
                  ) : (
                    <span className="text-on-surface-variant">
                      Based on your figures — the AI explanation was unavailable
                    </span>
                  )
                }
              >
                {explanation ? (
                  <div className="max-w-prose space-y-4">
                    <p className="leading-7 text-on-surface">{explanation.summary}</p>
                    {explanation.key_reasons.length > 0 && (
                      <ul className="space-y-2">
                        {explanation.key_reasons.map((reason) => (
                          <li key={reason} className="flex gap-2 leading-7 text-on-surface">
                            <span aria-hidden className="text-on-surface-variant">
                              •
                            </span>
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {explanation.next_step && (
                      <p className="border-t border-outline-variant/60 pt-4 text-sm leading-6 text-on-surface-variant">
                        {explanation.next_step}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="leading-7 text-on-surface-variant">Loading the explanation…</p>
                )}
              </Card>
              <Disclosure
                summary="How we calculated this"
                desc="The factor scores behind the recommendation."
              >
                <div className="flex flex-col gap-4">
                  {FACTOR_LABELS.map(([key, label, weight]) => (
                    <FactorStatBar
                      key={key}
                      label={label}
                      score={scoring.factor_scores[key]}
                      hint={`Counts for ${weight}% of the buy score`}
                    />
                  ))}
                </div>
                <p className="mt-5 max-w-prose border-t border-outline-variant/60 pt-4 text-sm leading-6 text-on-surface-variant">
                  Each factor contributes by the weight shown under it, combining into a buy score of{" "}
                  {scoring.composite_score} / 100. Above 55 favours buying and below 45 favours
                  renting, so a low score is a strong lean towards renting, not a weak
                  recommendation ({scoring.recommendation_strength} recommendation strength).
                </p>
              </Disclosure>
            </div>
            <div className="flex flex-col gap-6 md:col-span-5">
              <MetricStrip title="Key property figures" items={keyFigures} />
              <Disclosure summary="View full calculation">
                <MetricList items={fullCalculation} />
              </Disclosure>
              {data.statement_profile && (
                <StatementInsights profile={data.statement_profile} scoring={scoring} />
              )}
              <Alert variant="info">
                The buying estimate includes a minimum maintenance provision of 1% of the purchase
                price per year. Property-specific rates, levies, insurance and utilities may
                require additional budgeting.
              </Alert>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
