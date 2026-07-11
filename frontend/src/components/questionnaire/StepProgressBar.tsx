// Five segments. Completed segments are full, the active one fills by
// question count within the step, future ones stay empty.

import { TOTAL_STEPS } from "@/lib/questions";

interface StepProgressBarProps {
  currentStep: number; // 1-5
  questionIndexInStep: number; // 0-based
  questionsInStep: number;
  stepLabel: string;
}

function fillPercent(segment: number, props: StepProgressBarProps): number {
  if (segment < props.currentStep) return 100;
  if (segment > props.currentStep) return 0;
  if (props.questionsInStep === 0) return 0;
  return (props.questionIndexInStep / props.questionsInStep) * 100;
}

export default function StepProgressBar(props: StepProgressBarProps) {
  return (
    <div className="hidden flex-col gap-1.5 sm:flex" aria-label={`step ${props.currentStep} of ${TOTAL_STEPS}`}>
      <div className="flex justify-between font-mono text-label-caps text-on-surface-variant">
        <span>step {props.currentStep} of {TOTAL_STEPS}</span>
        <span>{props.stepLabel}</span>
      </div>
      <div className="flex w-64 gap-1.5 md:w-96">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((segment) => (
          <div key={segment} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-container-highest">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${fillPercent(segment, props)}%` }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
