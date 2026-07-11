"use client";

// One question per screen. The URL index is the source of truth.

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import AppHeader from "@/components/layout/AppHeader";
import QuestionScreen from "@/components/questionnaire/QuestionScreen";
import CurrencyInput from "@/components/questionnaire/CurrencyInput";
import RiskSelector from "@/components/questionnaire/RiskSelector";
import ToggleWithConditionalInput, {
  YesNoToggle,
} from "@/components/questionnaire/ToggleWithConditionalInput";
import { useQuestionnaire } from "@/context/QuestionnaireContext";
import {
  QuestionDef,
  RISK_OPTIONS,
  SessionAnswers,
  TOTAL_QUESTIONS,
  questionByIndex,
  questionIndexWithinStep,
  questionsInStep,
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
    case "toggle-conditional":
      return (
        <ToggleWithConditionalInput
          hasValue={answers.has_existing_debt}
          onToggle={(value) => setAnswer("has_existing_debt", value)}
          amount={answers.existing_debt_repayment}
          onAmountChange={(value) => setAnswer("existing_debt_repayment", value)}
          toggleLabel={question.inputLabel}
          amountLabel="MONTHLY REPAYMENT (ZAR)"
          amountSuffix="/ month"
        />
      );
    case "risk":
      return (
        <RiskSelector
          options={RISK_OPTIONS}
          value={answers[question.field] as number | null}
          onChange={(value) => setAnswer(question.field, value)}
        />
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
    // Final question: all answers go to the backend in one submit.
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
    <>
      <AppHeader
        showProgress
        currentStep={question.step}
        questionIndexInStep={questionIndexWithinStep(question)}
        questionsInStep={questionsInStep(question.step)}
      />
      <QuestionScreen
        headline={question.headline}
        subtext={question.subtext}
        whyWeAsk={question.whyWeAsk}
        onBack={goBack}
        onContinue={goContinue}
        canContinue={canContinue}
        busy={busy}
        errorMessage={errorMessage}
      >
        <QuestionField question={question} answers={state.answers} setAnswer={setAnswer} />
      </QuestionScreen>
    </>
  );
}
