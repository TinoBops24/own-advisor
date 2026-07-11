// Static questionnaire content. Only typed answers are ever persisted.

export interface SessionAnswers {
  gross_monthly_income: number | null;
  liquid_savings: number | null;
  purchase_price: number | null;
  monthly_living_expenses: number | null;
  has_existing_debt: boolean | null;
  existing_debt_repayment: number | null;
  // Assumption: Q6 built as a boolean toggle (no wireframe precedent).
  // Maps to the backend's 1-5 job_city_stability in api-client.ts.
  job_city_stability: boolean | null;
  time_horizon_years: number | null;
  max_rent_utilities: number | null;
  // Assumption: Q9 built as a boolean toggle (no wireframe precedent).
  maintenance_buffer: boolean | null;
  risk_appetite: number | null;
}

export const EMPTY_ANSWERS: SessionAnswers = {
  gross_monthly_income: null,
  liquid_savings: null,
  purchase_price: null,
  monthly_living_expenses: null,
  has_existing_debt: null,
  existing_debt_repayment: null,
  job_city_stability: null,
  time_horizon_years: null,
  max_rent_utilities: null,
  maintenance_buffer: null,
  risk_appetite: null,
};

export type FieldType = "currency" | "years" | "toggle" | "toggle-conditional" | "risk";

export interface QuestionDef {
  index: number; // 1-based position in the flow
  step: number; // stepper segment 1-4; segment 5 is the upload screen
  category: string;
  field: keyof SessionAnswers;
  type: FieldType;
  headline: string;
  subtext?: string;
  whyWeAsk?: string;
  inputLabel: string;
  suffix?: string;
}

export const QUESTIONS: QuestionDef[] = [
  {
    index: 1,
    step: 1,
    category: "Income",
    field: "gross_monthly_income",
    type: "currency",
    headline: "What is your gross monthly income?",
    subtext: "Before tax and deductions.",
    whyWeAsk:
      "income stability is the single largest factor in the buy-versus-rent decision, so we weight it at 25%.",
    inputLabel: "MONTHLY INCOME (ZAR)",
    suffix: "/ month",
  },
  {
    index: 2,
    step: 2,
    category: "Affordability",
    field: "liquid_savings",
    type: "currency",
    headline: "How much have you saved toward a deposit?",
    whyWeAsk:
      "a bigger deposit shrinks the bond, which lowers the monthly repayment we test your income against.",
    inputLabel: "TOTAL SAVINGS (ZAR)",
  },
  {
    index: 3,
    step: 2,
    category: "Affordability",
    field: "purchase_price",
    type: "currency",
    headline: "What's the purchase price of the house you're considering?",
    whyWeAsk:
      "the price sets the bond size. Every other affordability figure is measured against it.",
    inputLabel: "PURCHASE PRICE (ZAR)",
  },
  {
    index: 4,
    step: 2,
    category: "Affordability",
    field: "monthly_living_expenses",
    type: "currency",
    headline: "Roughly what do you spend each month on living costs?",
    subtext: "Groceries, transport, subscriptions, and similar day-to-day expenses.",
    whyWeAsk:
      "day-to-day costs determine how much of your income is genuinely free to carry a bond.",
    inputLabel: "MONTHLY LIVING COSTS (ZAR)",
    suffix: "/ month",
  },
  {
    index: 5,
    step: 2,
    category: "Affordability",
    field: "has_existing_debt",
    type: "toggle-conditional",
    headline: "Do you have any other debt — car finance, credit cards, a loan?",
    subtext: "If yes, tell us the monthly repayment amount.",
    whyWeAsk:
      "existing repayments count against the income available for a bond, exactly as a bank would assess it.",
    inputLabel: "MONTHLY REPAYMENT (ZAR)",
    suffix: "/ month",
  },
  {
    index: 6,
    step: 3,
    category: "Commitment",
    field: "job_city_stability",
    type: "toggle",
    headline: "Do you expect to stay in the same job and city for the next few years?",
    whyWeAsk:
      "buying only pays off if your income and location are stable enough to hold the property.",
    inputLabel: "STAYING PUT",
  },
  {
    index: 7,
    step: 3,
    category: "Commitment",
    field: "time_horizon_years",
    type: "years",
    headline: "How long do you plan to live in this home?",
    subtext:
      "This is one of the biggest factors in a buy-or-rent decision — it takes time for buying to outweigh the upfront costs of a purchase.",
    whyWeAsk:
      "transfer duty, bond fees and moving costs take years to earn back. Short stays usually favour renting.",
    inputLabel: "TIME HORIZON",
    suffix: "years",
  },
  {
    index: 8,
    step: 4,
    category: "Readiness",
    field: "max_rent_utilities",
    type: "currency",
    headline: "What could you comfortably pay in rent and utilities each month?",
    whyWeAsk:
      "we compare this against the estimated bond repayment to show which option strains your budget less.",
    inputLabel: "RENT + UTILITIES (ZAR)",
    suffix: "/ month",
  },
  {
    index: 9,
    step: 4,
    category: "Readiness",
    field: "maintenance_buffer",
    type: "toggle",
    headline: "Do you have savings set aside for home repairs and upkeep?",
    whyWeAsk:
      "owners carry repair costs a landlord would otherwise cover. A buffer makes buying safer.",
    inputLabel: "UPKEEP SAVINGS",
  },
  {
    index: 10,
    step: 4,
    category: "Readiness",
    field: "risk_appetite",
    type: "risk",
    headline: "How do you feel about financial risk?",
    subtext: "This shapes how heavily we weigh interest-rate movement in your recommendation.",
    whyWeAsk:
      "a bond exposes you to rate changes; renting trades that risk for less control over long-term housing costs.",
    inputLabel: "RISK APPETITE",
  },
];

export const RISK_OPTIONS = [
  { value: 1 as const, title: "Very cautious", description: "Certainty matters most; avoid risk" },
  { value: 2 as const, title: "Cautious", description: "Prefer safety over higher returns" },
  { value: 3 as const, title: "Balanced", description: "Weigh risk and reward evenly" },
  { value: 4 as const, title: "Comfortable", description: "Accept some risk for better outcomes" },
  { value: 5 as const, title: "Adventurous", description: "Embrace risk for maximum upside" },
];

export const TOTAL_QUESTIONS = QUESTIONS.length;
export const TOTAL_STEPS = 5; // 4 question segments + upload

export function questionByIndex(index: number): QuestionDef | undefined {
  return QUESTIONS.find((q) => q.index === index);
}

export function questionsInStep(step: number): number {
  return QUESTIONS.filter((q) => q.step === step).length;
}

// 0-based position of a question inside its own stepper segment.
export function questionIndexWithinStep(question: QuestionDef): number {
  return QUESTIONS.filter((q) => q.step === question.step && q.index < question.index).length;
}
