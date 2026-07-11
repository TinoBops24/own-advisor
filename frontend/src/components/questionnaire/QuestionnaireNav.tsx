// Back link and Continue button under every question.

import { ArrowLeft, ArrowRight } from "lucide-react";

interface QuestionnaireNavProps {
  onBack: () => void;
  onContinue: () => void;
  canContinue: boolean;
  continueLabel?: string;
  busy?: boolean;
}

export default function QuestionnaireNav({
  onBack,
  onContinue,
  canContinue,
  continueLabel = "Continue",
  busy = false,
}: QuestionnaireNavProps) {
  return (
    <div className="flex items-center justify-between pt-2">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="flex min-h-11 items-center gap-2 rounded px-2 text-on-surface-variant hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <button
        type="button"
        onClick={onContinue}
        disabled={!canContinue || busy}
        className="flex min-h-11 items-center gap-2 rounded bg-primary px-6 py-2.5 font-semibold text-on-primary transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-surface disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-on-surface-variant"
      >
        {busy ? "Saving…" : continueLabel}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
