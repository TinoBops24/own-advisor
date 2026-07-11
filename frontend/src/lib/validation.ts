// One validator per field type. Inline errors, no toasts.

import { QuestionDef, SessionAnswers } from "./questions";

export function isAnswerValid(question: QuestionDef, answers: SessionAnswers): boolean {
  switch (question.type) {
    case "currency": {
      const value = answers[question.field];
      return typeof value === "number" && value > 0;
    }
    case "years": {
      const value = answers[question.field];
      return typeof value === "number" && value >= 0 && value <= 50;
    }
    case "toggle": {
      return typeof answers[question.field] === "boolean";
    }
    case "toggle-conditional": {
      // Yes needs an amount. No is complete on its own.
      if (answers.has_existing_debt === false) return true;
      if (answers.has_existing_debt === true) {
        return (
          typeof answers.existing_debt_repayment === "number" &&
          answers.existing_debt_repayment > 0
        );
      }
      return false;
    }
    case "risk": {
      const value = answers[question.field];
      return typeof value === "number" && value >= 1 && value <= 5;
    }
  }
}
