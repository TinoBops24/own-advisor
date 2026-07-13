// Back link and Continue button under every question.

import { ArrowLeft, ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";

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
      <Button
        onClick={onContinue}
        disabled={!canContinue || busy}
        endIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
      >
        {busy ? "Saving…" : continueLabel}
      </Button>
    </div>
  );
}
