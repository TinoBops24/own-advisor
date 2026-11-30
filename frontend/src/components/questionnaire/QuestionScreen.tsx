// Shared shell for every question screen: step list, question card, answers so far

import { Check } from "lucide-react";
import { ReactNode } from "react";
import { STEP_NAMES } from "@/lib/questions";
import QuestionnaireNav from "./QuestionnaireNav";
import WhyWeAskNote from "./WhyWeAskNote";

interface QuestionScreenProps {
  step: number;
  category: string;
  headline: string;
  subtext?: string;
  whyWeAsk?: string;
  onBack: () => void;
  onContinue: () => void;
  canContinue: boolean;
  continueLabel?: string;
  busy?: boolean;
  errorMessage?: string;
  aside?: ReactNode;
  children: ReactNode;
}

function StepList({ step }: { step: number }) {
  return (
    <ol aria-label="Steps" className="hidden flex-col gap-1 pt-16 lg:flex">
      {STEP_NAMES.map((name, i) => {
        const n = i + 1;
        const done = n < step;
        const now = n === step;
        return (
          <li
            key={name}
            aria-current={now ? "step" : undefined}
            className={`flex items-center gap-3 py-1.5 text-sm ${now ? "font-semibold text-forest-900" : "text-forest-muted"}`}
          >
            <span
              className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-xs font-bold ${
                done ? "bg-forest-900 text-white" : now ? "bg-forest-400 text-forest-900" : "bg-white text-forest-muted ring-1 ring-inset ring-forest-line"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : n}
            </span>
            <span>
              {name}
              {n === 5 && <span className="ml-1 text-xs font-medium text-forest-muted">optional</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function QuestionScreen(props: QuestionScreenProps) {
  return (
    <main className="flex-1 bg-forest-canvas pb-10">
      <div className="relative mx-auto -mt-10 grid max-w-[1240px] grid-cols-1 items-start gap-8 px-5 md:px-8 lg:grid-cols-[240px_minmax(0,1fr)_240px]">
        <StepList step={props.step} />
        <section className="q-card rounded-[28px] px-6 py-6 md:px-10 md:py-8" aria-labelledby="question-headline">
          <p className="text-[13px] font-semibold text-forest-700">{props.category}</p>
          <h1 id="question-headline" className="mt-2 text-[26px] font-normal leading-[1.2] tracking-[-0.025em] text-forest-900 md:text-[30px]">
            {props.headline}
          </h1>
          {props.subtext && <p className="mt-1.5 text-base leading-relaxed text-forest-muted">{props.subtext}</p>}
          <div className="mt-5">{props.children}</div>
          {props.whyWeAsk && (
            <div className="mt-4">
              <WhyWeAskNote text={props.whyWeAsk} />
            </div>
          )}
          {props.errorMessage && (
            <p role="alert" className="mt-4 text-sm text-error">
              {props.errorMessage}
            </p>
          )}
          <div className="mt-5 border-t border-forest-line pt-4">
            <QuestionnaireNav
              onBack={props.onBack}
              onContinue={props.onContinue}
              canContinue={props.canContinue}
              continueLabel={props.continueLabel}
              busy={props.busy}
            />
          </div>
        </section>
        <div className="lg:pt-16">{props.aside}</div>
      </div>
    </main>
  );
}
