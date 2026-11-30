"use client";

// Optional statement upload, step 5 of 5

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import AnswersSoFar from "@/components/questionnaire/AnswersSoFar";
import QuestionnaireHeader from "@/components/questionnaire/QuestionnaireHeader";
import QuestionScreen from "@/components/questionnaire/QuestionScreen";
import FileDropzone from "@/components/upload/FileDropzone";
import UploadHandlingNotice from "@/components/upload/UploadHandlingNotice";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import { ApiError, uploadStatement } from "@/lib/api-client";
import { TOTAL_QUESTIONS } from "@/lib/questions";

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const { state, dispatch } = useQuestionnaire();
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // A refresh loses the in-memory session; restart is safest
  if (state.sessionId === null) {
    if (typeof window !== "undefined") router.replace("/");
    return null;
  }
  const sessionId = state.sessionId;

  async function analyse() {
    setErrorMessage(null);
    setBusy(true);
    try {
      if (state.uploadedFile) {
        await uploadStatement(sessionId, state.uploadedFile);
      }
      router.push("/processing");
    } catch (error) {
      const detail =
        error instanceof ApiError
          ? error.message
          : "Something went wrong uploading the statement.";
      setErrorMessage(`${detail} You can remove the file and continue without it.`);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-forest-canvas">
      <QuestionnaireHeader currentStep={5} note="Optional" />
      <QuestionScreen
        step={5}
        category="Optional, sharpens your result"
        aside={<AnswersSoFar step={5} answers={state.answers} />}
        headline="Add a bank statement"
        subtext="A bank statement is used to check what you declared against your real spending, and flag anything missing, such as a loan repayment. This step is optional."
        onBack={() => router.push(`/assessment/${TOTAL_QUESTIONS}`)}
        onContinue={analyse}
        canContinue={!busy}
        continueLabel={busy ? "Reading statement…" : state.uploadedFile ? "Analyse" : "Analyse without statement"}
        errorMessage={errorMessage ?? undefined}
      >
        <div className="flex flex-col gap-4">
          <FileDropzone
            file={state.uploadedFile}
            onFileSelected={(file) => dispatch({ type: "SET_FILE", file })}
            maxSizeBytes={MAX_SIZE_BYTES}
          />
          <UploadHandlingNotice />
          {busy && (
            <div aria-live="polite" className="flex items-center gap-3 rounded-xl bg-forest-tint px-4 py-3">
              <Loader2 className="h-4 w-4 shrink-0 text-forest-700 motion-safe:animate-spin" aria-hidden="true" />
              <p className="text-sm leading-6 text-[#33433C]">
                Reading your statement. Longer statements can take up to a minute, so hang tight:
                the page is still working and will move on by itself.
              </p>
            </div>
          )}
        </div>
      </QuestionScreen>
    </div>
  );
}
