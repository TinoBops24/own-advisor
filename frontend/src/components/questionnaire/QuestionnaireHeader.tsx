// Photo strip over the questionnaire: wordmark, exit and five-step progress

import Image from "next/image";
import Link from "next/link";
import { STEP_NAMES, TOTAL_STEPS } from "@/lib/questions";

interface QuestionnaireHeaderProps {
  currentStep: number; // 1-5
  questionIndexInStep?: number; // 0-based
  questionsInStep?: number;
  // Right-hand note, such as "Question 6 of 17"
  note?: string;
}

// Completed segments are full, the active one fills by question count within the step
function fillPercent(segment: number, props: QuestionnaireHeaderProps): number {
  if (segment < props.currentStep) return 100;
  if (segment > props.currentStep) return 0;
  const total = props.questionsInStep ?? 0;
  return total === 0 ? 0 : ((props.questionIndexInStep ?? 0) / total) * 100;
}

export default function QuestionnaireHeader(props: QuestionnaireHeaderProps) {
  const stepName = STEP_NAMES[props.currentStep - 1];
  return (
    <header className="q-strip relative isolate overflow-hidden text-white">
      <Image src="/images/glasshouse/d1-hero.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[50%_40%]" />
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <Link href="/" className="flex items-center gap-3 text-base font-semibold text-white no-underline">
            <Image src="/logo.svg" alt="" width={32} height={32} priority className="h-8 w-8 shrink-0" />
            Buy or Rent Advisor
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-[10px] bg-white/5 px-4 text-sm font-semibold text-white no-underline ring-1 ring-inset ring-white/45 hover:bg-white/15"
          >
            Exit
          </Link>
        </div>
        <div aria-label={`Step ${props.currentStep} of ${TOTAL_STEPS}, ${stepName}`} className="pb-2">
          <div className="flex justify-between gap-4 text-[13px] text-white/90">
            <span>
              <b className="font-semibold text-white">
                Step {props.currentStep} of {TOTAL_STEPS}
              </b>
              , {stepName}
            </span>
            {props.note && <span className="tabular-nums">{props.note}</span>}
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden="true">
            {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((segment) => (
              <div key={segment} className="h-1 overflow-hidden rounded-full bg-white/30">
                <div
                  className={`h-full rounded-full transition-all ${segment < props.currentStep ? "bg-white" : "bg-forest-400"}`}
                  style={{ width: `${fillPercent(segment, props)}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
