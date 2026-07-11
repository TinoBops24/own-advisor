// Landing screen. The right-hand cards are a static illustration.

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import AppHeader from "@/components/layout/AppHeader";
import AffordabilityGauge from "@/components/results/AffordabilityGauge";
import FactorStatBar from "@/components/results/FactorStatBar";

export default function LandingPage() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-12 md:grid-cols-2 md:px-8 md:py-20">
        <div>
          <h1 className="text-display-lg-mobile text-on-surface md:text-display-lg">
            Should you buy or rent?
          </h1>
          <p className="mt-6 text-body-lg text-on-surface-variant">
            Get a transparent, explainable recommendation grounded in your real numbers. We show
            the reasoning behind every verdict.
          </p>
          <p className="mt-4 text-body-lg text-on-surface-variant">
            Answer a short set of questions about your income, savings and plans. Add a bank
            statement for a sharper read, or skip it. Takes about four minutes.
          </p>
          <Link
            href="/assessment/1"
            className="mt-8 inline-flex min-h-11 items-center gap-2 rounded bg-primary px-6 py-3 font-semibold text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-surface"
          >
            Start assessment
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <aside className="mt-8 flex gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-6 text-on-surface-variant">
              Your bank statement is never stored. We read it in the moment to classify your
              spending, then delete it the second your results are ready. Everything else is
              purged within 24 hours.
            </p>
          </aside>
        </div>

        <div aria-hidden="true" className="hidden flex-col gap-6 md:flex">
          <div className="rounded-lg bg-surface-container p-6 shadow-card">
            <p className="font-mono text-label-caps uppercase text-on-surface-variant">
              Your recommendation
            </p>
            <div className="mt-4 flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-md bg-primary text-headline-md text-on-primary">
                B
              </span>
              <div>
                <p className="text-data-lg font-sans font-bold text-on-surface">Buy</p>
                <p className="text-sm text-on-surface-variant">score 72 / 100 · moderate-high confidence</p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-4">
              <FactorStatBar label="Income stability" score={82} />
              <FactorStatBar label="Time horizon" score={88} />
              <FactorStatBar label="Risk appetite" score={61} />
            </div>
          </div>
          <div className="w-64 rounded-lg bg-surface-container p-6 shadow-card">
            <p className="font-mono text-label-caps uppercase text-on-surface-variant">
              Affordability
            </p>
            <div className="mt-4">
              <AffordabilityGauge score={88} />
            </div>
          </div>
        </div>
      </main>
      <footer className="border-t border-outline-variant">
        <div className="mx-auto max-w-6xl px-5 py-6 text-sm text-on-surface-variant md:px-8">
          © 2026 Buy or Rent Advisor. A transparent decision aid — not financial advice.
        </div>
      </footer>
    </>
  );
}
