"use client";

// Single context for the flow; no external state library

import { createContext, useContext, useReducer } from "react";
import { ExplanationContent } from "@/lib/api-client";
import { EMPTY_ANSWERS, SessionAnswers, TOTAL_QUESTIONS, questionByIndex } from "@/lib/questions";

interface QuestionnaireState {
  currentStep: number;
  currentQuestionIndex: number; // 1-based
  answers: SessionAnswers;
  uploadedFile: File | null;
  sessionId: string | null;
  // Kept here because /explain content is not persisted server-side
  explanation: ExplanationContent | null;
  // Whether that explanation was LLM-generated rather than the fallback
  explanationGenerated: boolean;
}

type QuestionnaireAction =
  | { type: "ANSWER_QUESTION"; field: keyof SessionAnswers; value: SessionAnswers[keyof SessionAnswers] }
  | { type: "NEXT_QUESTION" }
  | { type: "PREVIOUS_QUESTION" }
  | { type: "SET_FILE"; file: File | null }
  | { type: "SET_SESSION_ID"; sessionId: string }
  | { type: "SET_EXPLANATION"; explanation: ExplanationContent; generated: boolean }
  | { type: "RESET" };

const INITIAL_STATE: QuestionnaireState = {
  currentStep: 1,
  currentQuestionIndex: 1,
  answers: EMPTY_ANSWERS,
  uploadedFile: null,
  sessionId: null,
  explanation: null,
  explanationGenerated: false,
};

function stepForIndex(index: number): number {
  return questionByIndex(index)?.step ?? 5;
}

function reducer(state: QuestionnaireState, action: QuestionnaireAction): QuestionnaireState {
  switch (action.type) {
    case "ANSWER_QUESTION":
      return { ...state, answers: { ...state.answers, [action.field]: action.value } };
    case "NEXT_QUESTION": {
      const next = Math.min(state.currentQuestionIndex + 1, TOTAL_QUESTIONS);
      return { ...state, currentQuestionIndex: next, currentStep: stepForIndex(next) };
    }
    case "PREVIOUS_QUESTION": {
      const prev = Math.max(state.currentQuestionIndex - 1, 1);
      return { ...state, currentQuestionIndex: prev, currentStep: stepForIndex(prev) };
    }
    case "SET_FILE":
      return { ...state, uploadedFile: action.file };
    case "SET_SESSION_ID":
      return { ...state, sessionId: action.sessionId };
    case "SET_EXPLANATION":
      return { ...state, explanation: action.explanation, explanationGenerated: action.generated };
    case "RESET":
      return INITIAL_STATE;
  }
}

const QuestionnaireContext = createContext<{
  state: QuestionnaireState;
  dispatch: React.Dispatch<QuestionnaireAction>;
} | null>(null);

export function QuestionnaireProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  return (
    <QuestionnaireContext.Provider value={{ state, dispatch }}>
      {children}
    </QuestionnaireContext.Provider>
  );
}

export function useQuestionnaire() {
  const ctx = useContext(QuestionnaireContext);
  if (ctx === null) {
    throw new Error("useQuestionnaire must be used inside QuestionnaireProvider");
  }
  return ctx;
}
