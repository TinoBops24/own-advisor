// Side panel: the answers from the step before this one, with a link back to change them

import Link from "next/link";
import { Lock } from "lucide-react";
import { randFormat } from "@/lib/format";
import { LivingArrangement, QUESTIONS, QuestionDef, STEP_NAMES, SessionAnswers } from "@/lib/questions";

const ARRANGEMENTS: Record<LivingArrangement, string> = {
  renting: "Renting",
  paying_mortgage: "Paying off a bond",
  own_outright: "Own outright",
};

function display(question: QuestionDef, answers: SessionAnswers): string | null {
  const value = answers[question.field];
  switch (question.type) {
    case "currency":
      return typeof value === "number" ? randFormat(value) : question.optional ? "Not given" : null;
    case "years":
      return typeof value === "number" ? `${value} ${value === 1 ? "year" : "years"}` : null;
    case "toggle":
      return value === null ? null : value ? "Yes" : "No";
    case "living-arrangement":
      return answers.living_arrangement ? ARRANGEMENTS[answers.living_arrangement] : null;
    case "choice":
      return question.options?.find((option) => option.value === value)?.title ?? null;
    case "text":
      return (value as string) || "Not given";
    case "debts":
      return answers.debts.length ? `${answers.debts.length} ${answers.debts.length === 1 ? "debt" : "debts"}` : "None";
  }
}

export default function AnswersSoFar({ step, answers }: { step: number; answers: SessionAnswers }) {
  const previous = QUESTIONS.filter((question) => question.step === step - 1);
  const rows = previous
    .map((question) => [question.inputLabel.replace(" (ZAR)", ""), display(question, answers)] as const)
    .filter(([, value]) => value !== null);

  return (
    <aside className="flex flex-col gap-3">
      {rows.length > 0 && (
        <section className="rounded-xl bg-white p-5 ring-1 ring-inset ring-forest-line" aria-labelledby="answers-so-far">
          <h2 id="answers-so-far" className="text-sm font-semibold text-forest-900">
            {STEP_NAMES[step - 2]}: your answers
          </h2>
          <dl className="mt-2 divide-y divide-forest-line text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="py-2">
                <dt className="text-[13px] leading-5 text-forest-muted">{label}</dt>
                <dd className="font-semibold tabular-nums text-forest-900">{value}</dd>
              </div>
            ))}
          </dl>
          <Link href={`/assessment/${previous[0].index}`} className="mt-3 inline-block text-[13px] font-semibold text-forest-700 hover:underline">
            Change these answers
          </Link>
        </section>
      )}
      <p className="flex gap-2 text-[13px] leading-5 text-forest-muted">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Answers stay in this session and are removed after 2 hours.
      </p>
    </aside>
  );
}
