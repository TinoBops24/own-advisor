"use client";

// One question per screen

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import AnswersSoFar from "@/components/questionnaire/AnswersSoFar";
import QuestionnaireHeader from "@/components/questionnaire/QuestionnaireHeader";
import QuestionScreen from "@/components/questionnaire/QuestionScreen";
import CurrencyInput from "@/components/questionnaire/CurrencyInput";
import DebtEditor from "@/components/questionnaire/DebtEditor";
import LivingArrangementSelector from "@/components/questionnaire/LivingArrangementSelector";
import ChoiceSelector from "@/components/questionnaire/ChoiceSelector";
import YesNoToggle from "@/components/questionnaire/YesNoToggle";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import {
  QuestionDef,
  SessionAnswers,
  TOTAL_QUESTIONS,
  headlineFor,
  questionByIndex,
  questionIndexWithinStep,
  questionsInStep,
  subtextFor,
} from "@/lib/questions";
import { isAnswerValid } from "@/lib/validation";
import { ApiError, submitQuestionnaire } from "@/lib/api-client";

function QuestionField({
  question,
  answers,
  setAnswer,
}: {
  question: QuestionDef;
  answers: SessionAnswers;
  setAnswer: (field: keyof SessionAnswers, value: SessionAnswers[keyof SessionAnswers]) => void;
}) {
  switch (question.type) {
    case "currency":
      return (
        <CurrencyInput
          value={answers[question.field] as number | null}
          onChange={(value) => setAnswer(question.field, value)}
          label={question.inputLabel}
          suffix={question.suffix}
          autoFocus
        />
      );
    case "years":
      return (
        <CurrencyInput
          value={answers[question.field] as number | null}
          onChange={(value) => setAnswer(question.field, value)}
          label={question.inputLabel}
          suffix={question.suffix}
          prefix=""
          autoFocus
        />
      );
    case "toggle":
      return (
        <YesNoToggle
          value={answers[question.field] as boolean | null}
          onChange={(value) => setAnswer(question.field, value)}
          label={question.inputLabel}
        />
      );
    case "living-arrangement":
      return (
        <LivingArrangementSelector
          value={answers.living_arrangement}
          onChange={(value) => setAnswer("living_arrangement", value)}
        />
      );
    case "debts":
      return <DebtEditor debts={answers.debts} onChange={(value) => setAnswer("debts", value)} />;
    case "choice":
      return (
        <ChoiceSelector
          name={question.field}
          label={question.inputLabel}
          options={question.options ?? []}
          value={answers[question.field] as string | null}
          onChange={(value) => setAnswer(question.field, value as SessionAnswers[keyof SessionAnswers])}
        />
      );
    case "text":
      return (
        <label className="block">
          <span className="text-sm font-semibold text-forest-900">{question.inputLabel}</span>
          <input
            type="text"
            autoFocus
            maxLength={120}
            value={answers[question.field] as string}
            onChange={(event) => setAnswer(question.field, event.target.value)}
            placeholder={question.placeholder}
            className="mt-2 h-[58px] w-full rounded-xl bg-white px-4 text-lg text-forest-900 outline-none ring-1 ring-inset ring-[#9AA8A1] placeholder:text-forest-muted/50 focus:ring-2 focus:ring-forest-700"
          />
        </label>
      );
  }
}

export default function AssessmentPage({
  params,
}: {
  params: Promise<{ questionIndex: string }>;
}) {
  const { questionIndex } = use(params);
  const router = useRouter();
  const { state, dispatch } = useQuestionnaire();
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const index = parseInt(questionIndex, 10);
  const question = questionByIndex(index);
  if (!question) {
    router.replace("/assessment/1");
    return null;
  }

  const isLast = index === TOTAL_QUESTIONS;
  const canContinue = isAnswerValid(question, state.answers);

  function setAnswer(field: keyof SessionAnswers, value: SessionAnswers[keyof SessionAnswers]) {
    dispatch({ type: "ANSWER_QUESTION", field, value });
  }

  function goBack() {
    dispatch({ type: "PREVIOUS_QUESTION" });
    if (index === 1) {
      router.push("/");
    } else {
      router.push(`/assessment/${index - 1}`);
    }
  }

  async function goContinue() {
    setErrorMessage(undefined);
    if (!isLast) {
      dispatch({ type: "NEXT_QUESTION" });
      router.push(`/assessment/${index + 1}`);
      return;
    }
    // Final question: all answers go to the backend in one submit
    setBusy(true);
    try {
      const sessionId = await submitQuestionnaire(state.answers);
      dispatch({ type: "SET_SESSION_ID", sessionId });
      router.push("/upload");
    } catch (error) {
      const detail =
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
      setErrorMessage(detail);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-forest-canvas">
      <QuestionnaireHeader
        currentStep={question.step}
        questionIndexInStep={questionIndexWithinStep(question)}
        questionsInStep={questionsInStep(question.step)}
        note={`Question ${index} of ${TOTAL_QUESTIONS}`}
      />
      <QuestionScreen
        step={question.step}
        category={question.category}
        aside={<AnswersSoFar step={question.step} answers={state.answers} />}
        headline={headlineFor(question, state.answers)}
        subtext={subtextFor(question, state.answers)}
        whyWeAsk={question.whyWeAsk}
        onBack={goBack}
        onContinue={goContinue}
        canContinue={canContinue}
        busy={busy}
        errorMessage={errorMessage}
      >
        <QuestionField question={question} answers={state.answers} setAnswer={setAnswer} />
      </QuestionScreen>
    </div>
  );
}
