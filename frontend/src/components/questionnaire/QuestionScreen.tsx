// Shared shell for all ten question screens. Variation lives in children.

import QuestionnaireNav from "./QuestionnaireNav";
import WhyWeAskNote from "./WhyWeAskNote";

interface QuestionScreenProps {
  headline: string;
  subtext?: string;
  whyWeAsk?: string;
  onBack: () => void;
  onContinue: () => void;
  canContinue: boolean;
  continueLabel?: string;
  busy?: boolean;
  errorMessage?: string;
  children: React.ReactNode;
}

export default function QuestionScreen(props: QuestionScreenProps) {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-surface-dim px-5 py-10 md:py-16">
      <div className="mx-auto max-w-2xl rounded-lg bg-surface p-6 shadow-card md:p-10">
        <h1 className="text-display-lg-mobile text-on-surface">{props.headline}</h1>
        {props.subtext && (
          <p className="mt-3 text-body-lg text-on-surface-variant">{props.subtext}</p>
        )}
        <div className="mt-8">{props.children}</div>
        {props.whyWeAsk && (
          <div className="mt-6">
            <WhyWeAskNote text={props.whyWeAsk} />
          </div>
        )}
        {props.errorMessage && (
          <p role="alert" className="mt-4 text-sm text-error">
            {props.errorMessage}
          </p>
        )}
        <div className="mt-8">
          <QuestionnaireNav
            onBack={props.onBack}
            onContinue={props.onContinue}
            canContinue={props.canContinue}
            continueLabel={props.continueLabel}
            busy={props.busy}
          />
        </div>
      </div>
    </main>
  );
}
