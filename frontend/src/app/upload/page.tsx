"use client";

// Optional statement upload, step 5 of 5. Skipping is a first-class path.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import AppHeader from "@/components/layout/AppHeader";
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
            We classify statement-period spending and flag possible undeclared debt. Your answers,
            not the statement total, remain authoritative. This step is optional.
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
    </>
  );
}
