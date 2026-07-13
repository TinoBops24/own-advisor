// Top bar on every screen. Wordmark plus a small bar-chart logo mark.

import Link from "next/link";
import { ReactNode } from "react";
import StepProgressBar from "@/components/questionnaire/StepProgressBar";

interface AppHeaderProps {
  showProgress?: boolean;
  currentStep?: number;
  questionIndexInStep?: number;
  questionsInStep?: number;
  action?: ReactNode;
}

export default function AppHeader({
  showProgress = false,
  currentStep = 1,
  questionIndexInStep = 0,
  questionsInStep = 1,
  action,
}: AppHeaderProps) {
  return (
    <header className="border-b border-outline-variant bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md bg-inverse-surface"
            aria-hidden="true"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1.5" y="9" width="3" height="5.5" rx="1" fill="white" />
              <rect x="6.5" y="5" width="3" height="9.5" rx="1" fill="white" />
              <rect x="11.5" y="2" width="3" height="12.5" rx="1" fill="white" />
            </svg>
          </span>
          <span className="text-headline-md text-on-surface">Buy or Rent Advisor</span>
        </Link>
        {showProgress ? (
          <StepProgressBar
            currentStep={currentStep}
            questionIndexInStep={questionIndexInStep}
            questionsInStep={questionsInStep}
            stepLabel="questionnaire"
          />
        ) : (
          action
        )}
      </div>
    </header>
  );
}
