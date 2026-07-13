// One validator per field type. Inline errors, no toasts.

import { QuestionDef, SessionAnswers } from "./questions";

export function isAnswerValid(question: QuestionDef, answers: SessionAnswers): boolean {
  switch (question.type) {
    case "currency": {
      const value = answers[question.field];
      return typeof value === "number" && (question.allowZero ? value >= 0 : value > 0);
    }
    case "years": {
      const value = answers[question.field];
      return typeof value === "number" && value >= 0 && value <= 50;
    }
    case "toggle":
      return typeof answers[question.field] === "boolean";
    case "risk": {
      const value = answers[question.field];
      return typeof value === "number" && value >= 1 && value <= 5;
    }
    case "living-arrangement":
      return answers.living_arrangement !== null;
    case "debts":
      return answers.debts.every(
        (debt) =>
          typeof debt.monthly_repayment === "number" &&
          debt.monthly_repayment > 0 &&
          (debt.ongoing ||
            (typeof debt.remaining_months === "number" &&
              Number.isInteger(debt.remaining_months) &&
              debt.remaining_months > 0 &&
              debt.remaining_months <= 600)),
      );
  }
}
