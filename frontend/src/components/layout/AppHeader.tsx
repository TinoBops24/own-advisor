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
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-inverse-surface text-primary"
            aria-hidden="true"
          >
            {/* House with rising bars; the roof lines cross at the apex. */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10.5 14.2 3" />
              <path d="M20 10.5 9.8 3" />
              <path d="M5.8 10.2v9.3H10v-4h4v4h4.2v-9.3" />
              <path d="M9.2 13.8v1.7" />
              <path d="M12 11.8v3.7" />
              <path d="M14.8 9.8v5.7" />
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
