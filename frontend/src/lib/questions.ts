// Static questionnaire content; only typed answers are saved

export type LivingArrangement = "renting" | "paying_mortgage" | "own_outright";
export type PropertyType = "sectional_title" | "freehold";
export type EmploymentType = "permanent" | "contract" | "self_employed";
export type RateRiseResponse = "cover" | "cut_back" | "struggle";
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
  gross_monthly_income: number | null;
  first_time_buyer: boolean | null;
  living_arrangement: LivingArrangement | null;
  current_housing_cost: number | null;
  purchase_price: number | null;
  location: string;
  property_type: PropertyType | null;
  monthly_levy: number | null;
  monthly_rates: number | null;
  // Rent for a home like the one being bought; the API field name predates that meaning
  max_rent_utilities: number | null;
  liquid_savings: number | null;
  monthly_living_expenses: number | null;
  debts: DebtAnswer[];
  time_horizon_years: number | null;
  employment_type: EmploymentType | null;
  rate_rise_response: RateRiseResponse | null;
}

export const EMPTY_ANSWERS: SessionAnswers = {
  net_monthly_income: null,
  gross_monthly_income: null,
  first_time_buyer: null,
  living_arrangement: null,
  current_housing_cost: null,
  purchase_price: null,
  location: "",
  property_type: null,
  monthly_levy: null,
  monthly_rates: null,
  max_rent_utilities: null,
  liquid_savings: null,
  monthly_living_expenses: null,
  debts: [],
  time_horizon_years: null,
  employment_type: null,
  rate_rise_response: null,
};

export type FieldType = "currency" | "years" | "toggle" | "choice" | "text" | "living-arrangement" | "debts";

export interface ChoiceOption {
  value: string;
  title: string;
  description?: string;
}

export interface QuestionDef {
  index: number;
  step: number;
  category: string;
  field: keyof SessionAnswers;
  type: FieldType;
  headline: string;
  // Wording that follows on from the living-arrangement answer, so the
  // question names what the person pays
  headlineByArrangement?: Record<LivingArrangement, string>;
  subtext?: string;
  subtextByArrangement?: Record<LivingArrangement, string>;
  whyWeAsk?: string;
  inputLabel: string;
  suffix?: string;
  allowZero?: boolean;
  // A blank answer is allowed and sent as null
  optional?: boolean;
  options?: ChoiceOption[];
  placeholder?: string;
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
  // Step 1: about you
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
    inputLabel: "Net monthly income (ZAR)",
    suffix: "/ month",
  },
  {
    index: 2,
    step: 1,
    category: "Income",
    field: "gross_monthly_income",
    type: "currency",
    headline: "What is your gross monthly household income?",
    subtext: "Before tax, for everyone who would be on the bond together.",
    whyWeAsk:
      "banks usually keep a bond repayment within 30% of gross income, and the First Home Finance subsidy is based on household income.",
    inputLabel: "Gross household income (ZAR)",
    suffix: "/ month",
  },
  {
    index: 3,
    step: 1,
    category: "Income",
    field: "first_time_buyer",
    type: "toggle",
    headline: "Would this be your first home?",
    whyWeAsk: "first-time buyers may qualify for the government's First Home Finance subsidy.",
    inputLabel: "First home",
  },
  {
    index: 4,
    step: 1,
    category: "Current living situation",
    field: "living_arrangement",
    type: "living-arrangement",
    headline: "Which option best describes your current living situation?",
    subtext: "Choose the option that matches your current living arrangement.",
    whyWeAsk:
      "this gives context to your recommendation without adding another rent or mortgage amount.",
    inputLabel: "Current living arrangement",
  },
  {
    index: 5,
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
      "comparing what you pay today with a bond or a similar rental shows how much your monthly housing cost would actually change.",
    inputLabel: "Current housing cost (ZAR)",
    suffix: "/ month",
    allowZero: true,
  },

  // Step 2: the home
  {
    index: 6,
    step: 2,
    category: "The home",
    field: "purchase_price",
    type: "currency",
    headline: "What's the purchase price of the home you're considering?",
    whyWeAsk: "the price sets the transfer duty, attorney fees, the bond and the upkeep allowance.",
    inputLabel: "Purchase price (ZAR)",
  },
  {
    index: 7,
    step: 2,
    category: "The home",
    field: "location",
    type: "text",
    headline: "Where is the home?",
    subtext: "Suburb and city is enough. You can leave this blank.",
    whyWeAsk: "it lets your results link straight to homes for sale and to rent in that area.",
    inputLabel: "Suburb and city",
    placeholder: "e.g. Randburg, Johannesburg",
    optional: true,
  },
  {
    index: 8,
    step: 2,
    category: "The home",
    field: "property_type",
    type: "choice",
    headline: "What type of home is it?",
    whyWeAsk:
      "a sectional title home has a monthly levy, which usually covers building insurance; a freehold house usually doesn't.",
    inputLabel: "Type of home",
    options: [
      { value: "sectional_title", title: "Sectional title", description: "A flat, or a townhouse in a complex" },
      { value: "freehold", title: "Freehold", description: "A house on its own plot" },
    ],
  },
  {
    index: 9,
    step: 2,
    category: "The home",
    field: "monthly_levy",
    type: "currency",
    headline: "What is the monthly levy?",
    subtext: "It's on the property listing. Enter 0 if there's none, as with most freehold houses.",
    whyWeAsk: "the levy is part of the monthly cost of owning, on top of the bond.",
    inputLabel: "Monthly levy (ZAR)",
    suffix: "/ month",
    allowZero: true,
  },
  {
    index: 10,
    step: 2,
    category: "The home",
    field: "monthly_rates",
    type: "currency",
    headline: "What are the monthly municipal rates?",
    subtext: "Most listings show them. Leave blank if you don't know and we'll estimate them.",
    whyWeAsk:
      "rates differ between municipalities, so the real figure is better than our estimate from the price.",
    inputLabel: "Monthly rates (ZAR)",
    suffix: "/ month",
    allowZero: true,
    optional: true,
  },
  {
    index: 11,
    step: 2,
    category: "The home",
    field: "max_rent_utilities",
    type: "currency",
    headline: "What does a similar home rent for in that area?",
    subtext:
      "Look up a few homes like this one for rent on Property24 or Private Property. Rent only; owners pay water and electricity too. Leave blank if you're not sure and we'll estimate it.",
    whyWeAsk:
      "comparing the same home bought or rented is the only fair comparison. Your rent budget wouldn't be like-for-like.",
    inputLabel: "Rent for a similar home (ZAR)",
    suffix: "/ month",
    optional: true,
  },

  // Step 3: your money
  {
    index: 12,
    step: 3,
    category: "Your money",
    field: "liquid_savings",
    type: "currency",
    headline: "How much could you put towards buying?",
    subtext: "Your savings, leaving out the emergency fund you want to keep.",
    whyWeAsk:
      "transfer and bond costs are paid from this first. Only what's left becomes your deposit.",
    inputLabel: "Savings for buying (ZAR)",
    allowZero: true,
  },
  {
    index: 13,
    step: 3,
    category: "Your money",
    field: "monthly_living_expenses",
    type: "currency",
    headline: "Roughly how much do you spend each month on living costs?",
    subtext: "Include groceries, transport and day-to-day costs. Exclude housing and debt repayments.",
    whyWeAsk:
      "keeping housing and debt separate prevents us from subtracting the same expense twice.",
    inputLabel: "Monthly living costs (ZAR)",
    suffix: "/ month",
    allowZero: true,
  },
  {
    index: 14,
    step: 3,
    category: "Your money",
    field: "debts",
    type: "debts",
    headline: "What debt repayments do you currently have?",
    subtext:
      "Add each monthly repayment and how long it has left. Include a current mortgage only if it will continue after you move.",
    whyWeAsk:
      "repayments reduce the money available each month, while the remaining term shows when that cash may become available again.",
    inputLabel: "Existing debts",
  },

  // Step 4: your plans
  {
    index: 15,
    step: 4,
    category: "Your plans",
    field: "time_horizon_years",
    type: "years",
    headline: "If you bought the home you're considering, how long would you plan to live there?",
    subtext: "Buying has large once-off costs, so it usually takes years to pay off.",
    whyWeAsk:
      "we work out the year buying pulls ahead of renting and check whether you'd still be living there.",
    inputLabel: "Time horizon",
    suffix: "years",
  },
  {
    index: 16,
    step: 4,
    category: "Your plans",
    field: "employment_type",
    type: "choice",
    headline: "How are you employed?",
    whyWeAsk: "banks look at employment type when they decide whether to approve a bond.",
    inputLabel: "Employment",
    options: [
      { value: "permanent", title: "Permanent", description: "A permanent salaried job" },
      { value: "contract", title: "Contract", description: "A fixed-term or renewable contract" },
      { value: "self_employed", title: "Self-employed", description: "Your own business or freelance work" },
    ],
  },
  {
    index: 17,
    step: 4,
    category: "Your plans",
    field: "rate_rise_response",
    type: "choice",
    headline: "If your bond repayment went up by R1 000 next year, what would you do?",
    whyWeAsk:
      "interest rates change over the life of a bond, and a rise lands straight on your monthly budget.",
    inputLabel: "If rates rose",
    options: [
      { value: "cover", title: "Cover it without changing much" },
      { value: "cut_back", title: "Cut back on other spending" },
      { value: "struggle", title: "Struggle to pay it" },
    ],
  },
];

export const TOTAL_QUESTIONS = QUESTIONS.length;
export const TOTAL_STEPS = 5;

// Step 5 is the optional bank statement on /upload
export const STEP_NAMES = ["About you", "The home", "Your money", "Your plans", "Bank statement"];

export function questionByIndex(index: number): QuestionDef | undefined {
  return QUESTIONS.find((question) => question.index === index);
}

export function questionsInStep(step: number): number {
  return QUESTIONS.filter((question) => question.step === step).length;
}

export function questionIndexWithinStep(question: QuestionDef): number {
  return QUESTIONS.filter((candidate) => candidate.step === question.step && candidate.index < question.index).length;
}
