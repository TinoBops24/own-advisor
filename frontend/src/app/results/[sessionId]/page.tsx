"use client";

// The dashboard. Fetches the assembled result and composes the
// results building blocks into the final layout.

import { use, useEffect, useState } from "react";
import Link from "next/link";
import AppHeader from "@/components/layout/AppHeader";
import RecommendationCard from "@/components/results/RecommendationCard";
import AffordabilityGauge from "@/components/results/AffordabilityGauge";
import MetricStrip, { Metric } from "@/components/results/MetricStrip";
import SavingsCard from "@/components/results/SavingsCard";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import { Category, ResultsResponse, explain, getResults } from "@/lib/api-client";

function rand(value: number): string {
  return `R ${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;
}

const CATEGORY_LABELS: Record<Category, string> = {
  housing_cost: "Housing",
  transport: "Transport",
  debt_servicing: "Debt repayments",
  non_essential: "Day-to-day & lifestyle",
  savings_transfer: "Savings & investments",
  uncategorised: "Uncategorised",
};

export default function ResultsPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const { state, dispatch } = useQuestionnaire();
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string | null>(state.explanation);

  useEffect(() => {
    getResults(sessionId)
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [sessionId]);

  // The prose is not persisted server-side. If it is missing from memory
  // (page refresh), ask for it once after the scoring has loaded.
  useEffect(() => {
    if (explanation === null && data?.scoring) {
      explain(sessionId)
        .then((reply) => {
          if (reply.generated) {
            setExplanation(reply.explanation);
            dispatch({ type: "SET_EXPLANATION", explanation: reply.explanation });
          }
        })
        .catch(() => {
          // The numeric result stands on its own.
        });
    }
  }, [explanation, data, sessionId, dispatch]);

  if (error !== null) {
    return (
      <>
        <AppHeader />
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-headline-md text-on-surface">This result is not available</h1>
          <p className="mt-3 text-on-surface-variant">
            {error} Results are kept for 24 hours only.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded bg-primary px-6 py-3 font-semibold text-on-primary"
          >
            Start a new assessment
          </Link>
        </main>
      </>
    );
  }

  if (data === null) {
    return (
      <>
        <AppHeader />
        <main className="px-5 py-16 text-center text-on-surface-variant">Loading your result…</main>
      </>
    );
  }

  const scoring = data.scoring;
  if (scoring === null) {
    return (
      <>
        <AppHeader />
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="text-headline-md text-on-surface">This session has no score yet</h1>
          <Link
            href="/"
            className="mt-6 inline-block rounded bg-primary px-6 py-3 font-semibold text-on-primary"
          >
            Start a new assessment
          </Link>
        </main>
      </>
    );
  }

  const bondMetrics: Metric[] = [
    { label: "Monthly bond repayment", value: rand(scoring.bond.monthly_payment) },
    { label: "Deposit", value: rand(scoring.bond.deposit) },
    { label: "Bond amount", value: rand(scoring.bond.principal) },
    { label: "Interest rate", value: `${scoring.bond.annual_rate}%` },
    { label: "Term", value: `${scoring.bond.term_years} years` },
    { label: "Total monthly debt service", value: rand(scoring.monthly_debt_service) },
    {
      label: "Debt service share of income",
      value: `${Math.round(scoring.debt_service_ratio * 100)}%`,
    },
    {
      label: scoring.rent_vs_bond_gap >= 0 ? "Bond costs more than your rent budget by" : "Bond costs less than your rent budget by",
      value: rand(Math.abs(scoring.rent_vs_bond_gap)),
    },
  ];

  const spendingMetrics: Metric[] =
    data.totals_by_category === null
      ? []
      : (Object.entries(data.totals_by_category) as [Category, number][])
          .filter(([, total]) => total > 0)
          .map(([category, total]) => ({
            label: CATEGORY_LABELS[category],
            value: rand(total),
          }));

  return (
    <>
      <AppHeader />
      <main className="min-h-[calc(100vh-4rem)] bg-surface-dim px-5 py-10">
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-12">
          <div className="flex flex-col gap-6 md:col-span-7">
            <RecommendationCard
              verdict={scoring.verdict}
              compositeScore={scoring.composite_score}
              confidenceBand={scoring.confidence_band}
              factorScores={scoring.factor_scores}
            />
            <section className="rounded-lg bg-surface-container p-6 shadow-card">
              <h2 className="font-mono text-label-caps uppercase text-on-surface-variant">
                What this means
              </h2>
              <p className="mt-3 leading-7 text-on-surface">
                {explanation ??
                  "The plain-English explanation is not available right now. The verdict above is fully determined by the numbers on this page."}
              </p>
            </section>
            <MetricStrip title="The numbers" items={bondMetrics} />
          </div>
          <div className="flex flex-col gap-6 md:col-span-5">
            <section className="rounded-lg bg-surface-container p-6 shadow-card">
              <h2 className="font-mono text-label-caps uppercase text-on-surface-variant">
                Affordability
              </h2>
              <div className="mt-4">
                <AffordabilityGauge score={scoring.affordability_score} />
              </div>
              <p className="mt-3 text-center text-sm text-on-surface-variant">
                Share of income left after debt service
              </p>
            </section>
            <SavingsCard
              label="Deposit saved"
              value={rand(scoring.bond.deposit)}
              note="Every rand here shrinks the bond and its interest."
            />
            {spendingMetrics.length > 0 && (
              <MetricStrip title="Your spending, classified" items={spendingMetrics} />
            )}
          </div>
        </div>
      </main>
    </>
  );
}
