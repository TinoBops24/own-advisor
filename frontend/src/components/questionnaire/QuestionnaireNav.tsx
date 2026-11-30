// Back and Continue under every question

import { ArrowLeft, ArrowRight } from "lucide-react";

interface QuestionnaireNavProps {
  onBack: () => void;
  onContinue: () => void;
  canContinue: boolean;
  continueLabel?: string;
  busy?: boolean;
}

const base =
  "inline-flex min-h-12 items-center gap-2.5 rounded-[10px] px-5 text-[15px] font-semibold transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-forest-700";

export default function QuestionnaireNav({
  onBack,
  onContinue,
  canContinue,
  continueLabel = "Continue",
  busy = false,
}: QuestionnaireNavProps) {
  const disabled = !canContinue || busy;
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" onClick={onBack} className={`${base} text-forest-900 ring-1 ring-inset ring-[#9AA8A1] hover:ring-forest-900`}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>
      <button
        type="button"
        onClick={onContinue}
        disabled={disabled}
        className={`${base} group ${disabled ? "cursor-not-allowed bg-forest-line text-forest-muted" : "bg-forest-900 text-white hover:bg-[#12382F]"}`}
      >
        {busy ? "Saving…" : continueLabel}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </button>
    </div>
  );
}
