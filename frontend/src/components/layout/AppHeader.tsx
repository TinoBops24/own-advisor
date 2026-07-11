// Top bar on every screen. Wordmark only, per DESIGN.md.

import Link from "next/link";
import StepProgressBar from "@/components/questionnaire/StepProgressBar";

interface AppHeaderProps {
  showProgress?: boolean;
  currentStep?: number;
  questionIndexInStep?: number;
  questionsInStep?: number;
}

export default function AppHeader({
  showProgress = false,
  currentStep = 1,
  questionIndexInStep = 0,
  questionsInStep = 1,
}: AppHeaderProps) {
  return (
    <header className="border-b border-outline-variant bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="text-headline-md text-on-surface">
          Buy or Rent Advisor
        </Link>
        {showProgress && (
          <StepProgressBar
            currentStep={currentStep}
            questionIndexInStep={questionIndexInStep}
            questionsInStep={questionsInStep}
            stepLabel="questionnaire"
          />
        )}
      </div>
    </header>
  );
}
