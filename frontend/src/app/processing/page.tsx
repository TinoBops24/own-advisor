"use client";

// Runs classify, score, explain in sequence, then opens the dashboard.
// Stages mirror real calls; a minimum display time stops them flashing.

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/layout/AppHeader";
import AnalysisProgress, { AnalysisStage } from "@/components/processing/AnalysisProgress";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import { ApiError, classify, explain, score } from "@/lib/api-client";

const MIN_STAGE_MILLISECONDS = 700;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function ProcessingPage() {
  const router = useRouter();
  const { state, dispatch } = useQuestionnaire();
  const hasStatement = state.uploadedFile !== null;

  // "Reading statement" is already done at upload time, so it renders
  // complete immediately. It is omitted entirely when upload was skipped.
  const stageLabels = [
    ...(hasStatement ? ["Reading statement", "Classifying transactions"] : []),
    "Scoring profile",
    "Preparing recommendation",
  ];

  const [completedCount, setCompletedCount] = useState(hasStatement ? 1 : 0);
  const [failed, setFailed] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback(async () => {
    if (running.current || state.sessionId === null) return;
    running.current = true;
    setFailed(null);
    const sessionId = state.sessionId;
    try {
      if (hasStatement) {
        const [,] = await Promise.all([classify(sessionId), wait(MIN_STAGE_MILLISECONDS)]);
        setCompletedCount(2);
      }
      await Promise.all([score(sessionId), wait(MIN_STAGE_MILLISECONDS)]);
      setCompletedCount(hasStatement ? 3 : 1);
      const [explanation] = await Promise.all([explain(sessionId), wait(MIN_STAGE_MILLISECONDS)]);
      dispatch({ type: "SET_EXPLANATION", explanation: explanation.explanation });
      setCompletedCount(stageLabels.length);
      await wait(400);
      router.push(`/results/${sessionId}`);
    } catch (error) {
      const detail =
        error instanceof ApiError ? error.message : "The analysis failed unexpectedly.";
      setFailed(detail);
      running.current = false;
    }
    // stageLabels.length is derived from hasStatement, already a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sessionId, hasStatement, dispatch, router]);

  useEffect(() => {
    if (state.sessionId === null) {
      router.replace("/");
      return;
    }
    void run();
  }, [state.sessionId, router, run]);

  const stages: AnalysisStage[] = stageLabels.map((label, i) => ({
    label,
    status: i < completedCount ? "complete" : i === completedCount ? "active" : "pending",
  }));

  return (
    <>
      <AppHeader />
      <main className="min-h-[calc(100vh-4rem)] bg-surface-dim px-5 py-10 md:py-16">
        <div className="mx-auto max-w-xl rounded-lg bg-surface p-6 shadow-card md:p-10">
          <h1 className="text-display-lg-mobile text-on-surface">Working on your answer</h1>
          <p className="mt-3 text-body-lg text-on-surface-variant">
            The verdict is computed by transparent formulas, then explained in plain English.
          </p>
          <div className="mt-8">
            {failed === null ? (
              <>
                <AnalysisProgress
                  stages={stages}
                  percentComplete={(completedCount / stageLabels.length) * 100}
                />
                <p className="mt-6 text-sm leading-6 text-on-surface-variant">
                  Hang tight: this usually takes under a minute. Each step turns green as it
                  finishes, so you can see the analysis is still moving.
                </p>
              </>
            ) : (
              <div role="alert" className="rounded-md border border-error/40 bg-error-container/40 p-4">
                <p className="font-semibold text-on-error-container">The analysis hit a problem</p>
                <p className="mt-1 text-sm text-on-error-container">{failed}</p>
                <button
                  type="button"
                  onClick={() => void run()}
                  className="mt-4 min-h-11 rounded bg-primary px-5 py-2 font-semibold text-on-primary"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
