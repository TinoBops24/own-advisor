"use client";

// Optional statement upload, step 5 of 5. Skipping is a first-class path.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import AppHeader from "@/components/layout/AppHeader";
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

  // A refresh loses the in-memory session. Restart is the honest path.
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
    <>
      <AppHeader showProgress currentStep={5} questionsInStep={0} />
      <main className="min-h-[calc(100vh-4rem)] bg-surface-dim px-5 py-10 md:py-16">
        <div className="mx-auto max-w-2xl rounded-lg bg-surface p-6 shadow-card md:p-10">
          <p className="font-mono text-label-caps uppercase text-on-surface-variant">
            Optional · Sharpens your result
          </p>
          <h1 className="mt-2 text-display-lg-mobile text-on-surface">Add a bank statement</h1>
          <p className="mt-3 text-body-lg text-on-surface-variant">
            We read it to classify your spending — housing, transport, debt and savings — so your
            recommendation reflects how you actually live. This step is optional.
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
            <button
              type="button"
              onClick={analyse}
              disabled={busy}
              className="flex min-h-11 items-center gap-2 rounded bg-primary px-6 py-2.5 font-semibold text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-surface disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Uploading…" : state.uploadedFile ? "Analyse" : "Analyse without statement"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
