// Top bar on every screen; wordmark plus log

import Image from "next/image";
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
    <header className="border-b border-[#F5F5F7] bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/logo.svg"
            alt=""
            width={36}
            height={36}
            priority
            className="h-9 w-9 shrink-0"
          />
          <span className="whitespace-nowrap text-lg font-semibold text-on-surface sm:text-headline-md">Buy or Rent Advisor</span>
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
