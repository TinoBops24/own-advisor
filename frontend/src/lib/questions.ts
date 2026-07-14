// Static questionnaire content. Only typed answers are ever persisted.

export type LivingArrangement = "renting" | "paying_mortgage" | "own_outright";
export type DebtType =
  | "vehicle_finance"
  | "personal_loan"
  | "credit_card"
  | "retail_account"
  | "student_loan"
  | "existing_home_loan"
  | "other";

export interface DebtAnswer {
  id: string;
  debt_type: DebtType;
  monthly_repayment: number | null;
  remaining_months: number | null;
  ongoing: boolean;
}

export interface SessionAnswers {
  net_monthly_income: number | null;
  living_arrangement: LivingArrangement | null;
  current_housing_cost: number | null;
  liquid_savings: number | null;
  purchase_price: number | null;
  monthly_living_expenses: number | null;
  debts: DebtAnswer[];
  job_city_stability: boolean | null;
  time_horizon_years: number | null;
  max_rent_utilities: number | null;
  risk_appetite: number | null;
}

export const EMPTY_ANSWERS: SessionAnswers = {
  net_monthly_income: null,
  living_arrangement: null,
  current_housing_cost: null,
  liquid_savings: null,
  purchase_price: null,
  monthly_living_expenses: null,
  debts: [],
  job_city_stability: null,
  time_horizon_years: null,
  max_rent_utilities: null,
  risk_appetite: null,
};

export type FieldType =
  | "currency"
  | "years"
  | "toggle"
  | "risk"
  | "living-arrangement"
  | "debts";

export interface QuestionDef {
  index: number;
  step: number;
  category: string;
  field: keyof SessionAnswers;
  type: FieldType;
  headline: string;
  // Wording that follows on from the living-arrangement answer, so the
  // question names what the person actually pays.
  headlineByArrangement?: Record<LivingArrangement, string>;
  subtext?: string;
  subtextByArrangement?: Record<LivingArrangement, string>;
  whyWeAsk?: string;
  inputLabel: string;
  suffix?: string;
  allowZero?: boolean;
}

export function headlineFor(question: QuestionDef, answers: SessionAnswers): string {
  const arrangement = answers.living_arrangement;
  if (question.headlineByArrangement && arrangement) {
    return question.headlineByArrangement[arrangement];
  }
  return question.headline;
}

export function subtextFor(question: QuestionDef, answers: SessionAnswers): string | undefined {
  const arrangement = answers.living_arrangement;
  if (question.subtextByArrangement && arrangement) {
    return question.subtextByArrangement[arrangement];
  }
  return question.subtext;
}

export const QUESTIONS: QuestionDef[] = [
  {
    index: 1,
    step: 1,
    category: "Income",
    field: "net_monthly_income",
    type: "currency",
    headline: "What is your net monthly income?",
    subtext: "The amount that reaches your account after tax and other salary deductions.",
    whyWeAsk:
      "we use the money you actually receive to calculate what remains after your monthly commitments.",
    inputLabel: "NET MONTHLY INCOME (ZAR)",
    suffix: "/ month",
  },
  {
    index: 2,
    step: 1,
    category: "Current living situation",
    field: "living_arrangement",
    type: "living-arrangement",
    headline: "Which option best describes your current living situation?",
    subtext: "Choose the option that matches your current living arrangement.",
    whyWeAsk:
      "this gives context to your recommendation without adding another rent or mortgage amount.",
    inputLabel: "CURRENT LIVING ARRANGEMENT",
  },
  {
    index: 3,
    step: 1,
    category: "Current living situation",
    field: "current_housing_cost",
    type: "currency",
    headline: "What do you currently pay for housing each month?",
    headlineByArrangement: {
      renting: "What do you currently pay in rent each month?",
      paying_mortgage: "What do you currently pay on your bond each month?",
      own_outright: "What do you currently pay in levies, rates and utilities each month?",
    },
    subtext: "Include levies, rates and utilities. Enter 0 if you live rent-free.",
    subtextByArrangement: {
      renting: "Include levies, rates and utilities. Enter 0 if you live rent-free.",
      paying_mortgage: "Include levies, rates and utilities alongside the bond repayment.",
      own_outright: "Enter 0 if you have no ongoing housing costs.",
    },
    whyWeAsk:
      "comparing what you pay today with a bond or your target rent shows how much your monthly housing commitment would actually change.",
    inputLabel: "CURRENT HOUSING COST (ZAR)",
    suffix: "/ month",
    allowZero: true,
  },
  {
    index: 4,
    step: 2,
    category: "Affordability",
    field: "liquid_savings",
    type: "currency",
    headline: "How much have you saved toward a deposit?",
    whyWeAsk:
      "a bigger deposit shrinks the bond, which lowers the monthly repayment in the buying scenario.",
    inputLabel: "TOTAL SAVINGS (ZAR)",
    allowZero: true,
  },
  {
    index: 5,
    step: 2,
    category: "Affordability",
    field: "purchase_price",
    type: "currency",
    headline: "What's the purchase price of the house you're considering?",
    whyWeAsk:
      "the price sets the bond size and the minimum monthly maintenance provision.",
    inputLabel: "PURCHASE PRICE (ZAR)",
  },
  {
    index: 6,
    step: 2,
    category: "Affordability",
    field: "monthly_living_expenses",
    type: "currency",
    headline: "Roughly how much do you spend each month on living costs?",
    subtext: "Include groceries, transport and day-to-day costs. Exclude housing and debt repayments.",
    whyWeAsk:
      "keeping housing and debt separate prevents us from subtracting the same expense twice.",
    inputLabel: "MONTHLY LIVING COSTS (ZAR)",
    suffix: "/ month",
    allowZero: true,
  },
  {
    index: 7,
    step: 2,
    category: "Affordability",
    field: "debts",
    type: "debts",
    headline: "What debt repayments do you currently have?",
    subtext:
      "Add each monthly repayment and how long it has left. Include a current mortgage only if it will continue after you move.",
    whyWeAsk:
      "repayments reduce the money available each month, while the remaining term shows when that cash may become available again.",
    inputLabel: "EXISTING DEBTS",
  },
  {
    index: 8,
    step: 3,
    category: "Commitment",
    field: "job_city_stability",
    type: "toggle",
    headline: "Do you expect to stay in the same job and city for the next few years?",
    whyWeAsk:
      "buying is a long-term commitment, so stable work and location materially strengthen the case for ownership.",
    inputLabel: "STAYING PUT",
  },
  {
    index: 9,
    step: 3,
    category: "Commitment",
    field: "time_horizon_years",
    type: "years",
    headline: "If you bought the home you're considering, how long would you plan to live there?",
    subtext:
      "Short stays may not recover the upfront and resale costs of buying. Six years or more is treated as a long horizon.",
    whyWeAsk:
      "how long you plan to stay helps us assess whether buying's upfront and ongoing costs are likely to pay off over time.",
    inputLabel: "TIME HORIZON",
    suffix: "years",
  },
  {
    index: 10,
    step: 4,
    category: "Readiness",
    field: "max_rent_utilities",
    type: "currency",
    headline: "What could you comfortably pay in rent and utilities each month?",
    whyWeAsk:
      "we use this to estimate how much money renting would leave each month beside the buying estimate.",
    inputLabel: "RENT + UTILITIES (ZAR)",
    suffix: "/ month",
  },
  {
    index: 11,
    step: 4,
    category: "Readiness",
    field: "risk_appetite",
    type: "risk",
    headline: "How do you feel about financial risk?",
    subtext: "This reflects how comfortable you are with the financial uncertainty of ownership.",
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
export const TOTAL_STEPS = 5;

export function questionByIndex(index: number): QuestionDef | undefined {
  return QUESTIONS.find((question) => question.index === index);
}

export function questionsInStep(step: number): number {
  return QUESTIONS.filter((question) => question.step === step).length;
}

export function questionIndexWithinStep(question: QuestionDef): number {
  return QUESTIONS.filter((candidate) => candidate.step === question.step && candidate.index < question.index).length;
}
