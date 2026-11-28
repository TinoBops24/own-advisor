// One validator per field type; inline errors, no toasts

import { QuestionDef, SessionAnswers } from "./questions";

export function isAnswerValid(question: QuestionDef, answers: SessionAnswers): boolean {
  switch (question.type) {
    case "currency": {
      const value = answers[question.field];
      if (value === null && question.optional) return true;
      return typeof value === "number" && (question.allowZero ? value >= 0 : value > 0);
    }
    case "choice":
      return answers[question.field] !== null;
    case "text": {
      const value = answers[question.field];
      return question.optional || (typeof value === "string" && value.trim() !== "");
    }
    case "years": {
      const value = answers[question.field];
      return typeof value === "number" && value >= 0 && value <= 50;
    }
    case "toggle":
      return typeof answers[question.field] === "boolean";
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
