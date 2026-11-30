"use client";

// Runs classify, score, explain in sequence, then opens the dashboard


import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QuestionnaireHeader from "@/components/questionnaire/QuestionnaireHeader";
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
      dispatch({
        type: "SET_EXPLANATION",
        explanation: explanation.explanation,
        generated: explanation.generated,
      });
      setCompletedCount(stageLabels.length);
      await wait(400);
      router.push(`/results/${sessionId}`);
    } catch (error) {
      const detail =
        error instanceof ApiError ? error.message : "The analysis failed unexpectedly.";
      setFailed(detail);
      running.current = false;
    }
    // stageLabels.length is derived from hasStatement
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
    <div className="flex min-h-screen flex-col bg-forest-canvas">
      <QuestionnaireHeader currentStep={5} questionIndexInStep={1} questionsInStep={1} note="Analysing" />
      <main className="flex-1 bg-forest-canvas px-5 pb-10 md:px-8">
        <div className="q-card relative mx-auto -mt-10 max-w-[720px] rounded-[28px] px-6 py-6 md:px-10 md:py-8">
          <p className="text-[13px] font-semibold text-forest-700">Almost there</p>
          <h1 className="mt-2 text-[26px] font-normal leading-[1.2] tracking-[-0.025em] text-forest-900 md:text-[30px]">
            Working on your answer
          </h1>
          <p className="mt-1.5 text-base leading-relaxed text-forest-muted">
            We crunch the numbers, then provide a simple recommendation for you to follow.
          </p>
          <div className="mt-6">
            {failed === null ? (
              <>
                <AnalysisProgress
                  stages={stages}
                  percentComplete={(completedCount / stageLabels.length) * 100}
                />
                <p className="mt-6 border-t border-forest-line pt-4 text-sm leading-6 text-forest-muted">
                  Hang tight: long statements can take up to 3 minutes to classify. Each step
                  turns green as it finishes, so you can see the analysis is still moving.
                </p>
              </>
            ) : (
              <div role="alert" className="rounded-xl bg-error-container/40 px-4 py-3 ring-1 ring-inset ring-error/30">
                <p className="font-semibold text-on-error-container">The analysis hit a problem</p>
                <p className="mt-1 text-sm text-on-error-container">{failed}</p>
                <button
                  type="button"
                  onClick={() => void run()}
                  className="mt-4 inline-flex min-h-12 items-center rounded-[10px] bg-forest-900 px-5 text-[15px] font-semibold text-white transition hover:bg-[#12382F] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-forest-700"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
