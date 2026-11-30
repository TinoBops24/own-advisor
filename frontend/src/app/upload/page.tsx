"use client";

// Optional statement upload, step 5 of 5

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import QuestionnaireHeader from "@/components/questionnaire/QuestionnaireHeader";
import FileDropzone from "@/components/upload/FileDropzone";
import UploadHandlingNotice from "@/components/upload/UploadHandlingNotice";
import Button from "@/components/ui/Button";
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
      <main className="flex-1 bg-forest-canvas px-5 pb-10 md:px-8">
        <div className="q-card relative mx-auto -mt-10 max-w-[720px] rounded-[28px] px-6 py-6 md:px-10 md:py-8">
          <p className="text-[13px] font-semibold text-forest-700">
            Optional, sharpens your result
          </p>
          <h1 className="mt-2 text-display-lg-mobile text-on-surface">Add a bank statement</h1>
          <p className="mt-3 text-body-lg text-on-surface-variant">
            A bank statement is used to check what you declared against your real spending, and flag anything missing, such as a loan repayment.
            This step is optional.
          </p>

          <div className="mt-8 flex flex-col gap-6">
            <FileDropzone
              file={state.uploadedFile}
              onFileSelected={(file) => dispatch({ type: "SET_FILE", file })}
              maxSizeBytes={MAX_SIZE_BYTES}
            />
            <UploadHandlingNotice />
          </div>

          {errorMessage && (
            <p role="alert" className="mt-4 text-sm text-error">
              {errorMessage}
            </p>
          )}

          {busy && (
            <div
              aria-live="polite"
              className="mt-6 flex items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4"
            >
              <Loader2
                className="h-5 w-5 shrink-0 text-primary motion-safe:animate-spin"
                aria-hidden="true"
              />
              <p className="text-sm leading-6 text-on-surface-variant">
                Reading your statement. Longer statements can take up to a minute, so hang tight:
                the page is still working and will move on by itself.
              </p>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.push(`/assessment/${TOTAL_QUESTIONS}`)}
              aria-label="Back"
              className="flex min-h-11 items-center gap-2 rounded px-2 text-on-surface-variant hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <Button
              onClick={analyse}
              disabled={busy}
              endIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {busy
                ? "Reading statement…"
                : state.uploadedFile
                  ? "Analyse"
                  : "Analyse without statement"}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
