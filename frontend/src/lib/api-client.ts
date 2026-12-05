// Typed client for the FastAPI backend; shapes mirror the Pydantic models

import { SessionAnswers } from "./questions";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const RETRY_DELAYS_MS = [1500, 3500, 7000];

export type Verdict = "buy" | "rent" | "marginal";
export type RecommendationStrength = "low" | "moderate" | "moderate-high" | "high";
export type DebtTenureClass = "none" | "short" | "medium" | "long";
// Statement check against declared income
export type IncomeCheck =
  | "not_checked"
  | "corroborated"
  | "below_declared"
  | "above_declared";

export interface FactorScores {
  disposable_income: number;
  time_horizon: number;
  employment: number;
  rate_rise_comfort: number;
}

// Upper bounds are null for an open-ended top band
export interface Rates {
  prime_rate: number;
  prime_checked: string; // ISO date
  bond_term_years: number;
  transfer_duty: [number | null, number, number][]; // [upper, duty at lower bound, rate above it]
  conveyancing_fees: [number | null, number, number, number, number][]; // [upper, base, lower, step, per step]
  deeds_transfer_fees: [number | null, number][];
  deeds_bond_fees: [number | null, number][];
  deeds_lodgement_fee: number;
  fica_fee_per_person: number;
  attorney_sundries: number;
  vat_rate: number;
  bank_initiation_fee: number;
  bank_service_fee: number;
  maintenance_share: number;
  rates_fallback_share: number;
  bank_repayment_limit: number;
  rate_stress_points: number;
  first_home_finance_income_limit: number;
  projection: {
    years: number;
    house_price_growth: number;
    rent_growth: number;
    owner_cost_growth: number;
    investment_return: number;
    selling_costs_share: number;
  };
}

// Server-side read of the backend's rates and fee tables; null if the API is unreachable.
// Pages that use it are cached for as long as this, including a copy built while the backend was down
// (e.g. when both deploy at once), so keep it short: a failed read then clears within minutes, not an hour
export async function getRates(): Promise<Rates | null> {
  try {
    const response = await fetch(`${BASE_URL}/rates`, {
      next: { revalidate: 300 },
      // Covers a cold start: the backend scales to zero and takes ~10s to wake
      signal: AbortSignal.timeout(20000),
    });
    return response.ok ? ((await response.json()) as Rates) : null;
  } catch {
    return null;
  }
}

// Weights mirror the backend's WEIGHTS in app/config.py
export const FACTOR_LABELS: [keyof FactorScores, string, number][] = [
  ["disposable_income", "Disposable income", 40],
  ["time_horizon", "Time horizon", 25],
  ["employment", "Employment", 25],
  ["rate_rise_comfort", "Coping with a rate rise", 10],
];

export interface BondFigures {
  principal: number;
  deposit: number;
  annual_rate: number;
  term_years: number;
  monthly_payment: number;
}

export interface ScoringResult {
  session_id: string;
  verdict: Verdict;
  composite_score: number;
  recommendation_strength: RecommendationStrength;
  affordability_gated: boolean;
  factor_scores: FactorScores;
  bond: BondFigures;
  maintenance_provision: number;
  total_monthly_debt: number;
  current_housing_cost: number;
  target_rent: number;
  rent_estimated?: boolean;
  declared_living_expenses: number;
  effective_living_expenses: number;
  declared_outflow: number;
  observed_outflow: number | null;
  unexplained_outflow: number;
  statement_adjusted_expenses: boolean;
  declared_income: number;
  observed_income: number | null;
  income_check: IncomeCheck;
  buy_money_left: number;
  rent_money_left: number;
  money_left_difference: number;
  weighted_debt_tenure_months: number | null;
  debt_tenure_classification: DebtTenureClass;
  has_ongoing_debt: boolean;
  statement_monthly_debt: number | null;
  debt_from_statement: boolean;
  statement_debt_discrepancy: boolean;
  // Finance model
  upfront_costs: UpfrontCosts;
  cash_shortfall: number;
  ownership_costs: OwnershipCosts;
  bond_affordability: BondAffordability;
  rate_stress: RateStress;
  first_home_finance_eligible: boolean | null;
  projection: WealthProjection;
  pays_off_within_stay: boolean;
  // Set only when buying doesn't fit the savings and monthly budget yet
  savings_plan?: SavingsPlan | null;
}

export interface SavingsPlan {
  // null when no amount of saving makes this home fit
  target_savings: number | null;
  current_savings: number;
  // Left each month after living costs, debt and current housing
  monthly_spare: number;
  // Yearly return above inflation (0.02 = 2%)
  real_return: number;
  suggested_share: number;
  max_months: number;
  suggested_months: number | null;
}

export interface UpfrontCosts {
  transfer_duty: number;
  transfer_attorney_fee: number;
  bond_attorney_fee: number;
  attorney_disbursements: number;
  deeds_office_fees: number;
  bank_initiation_fee: number;
  total: number;
}

export interface OwnershipCosts {
  bond_repayment: number;
  bank_service_fee: number;
  levy: number;
  rates: number;
  rates_estimated: boolean;
  maintenance: number;
  total: number;
}

export interface BondAffordability {
  share_of_gross: number | null;
  limit_share: number;
  likely_approval: boolean | null;
}

export interface RateStress {
  annual_rate: number;
  monthly_payment: number;
  increase: number;
}

// Index is years from now
export interface WealthProjection {
  buy: number[];
  rent: number[];
  break_even_year: number | null;
  // Assumptions behind the lines, as yearly shares (0.05 = 5%)
  house_price_growth: number;
  rent_growth: number;
  owner_cost_growth: number;
  investment_return: number;
  selling_costs_share: number;
}

// The answers the results page refers back to
export interface QuestionnaireAnswers {
  liquid_savings: number;
  gross_monthly_income: number | null;
  first_time_buyer: boolean | null;
  location: string | null;
  time_horizon_years: number;
}

export interface StatementProfile {
  period_start: string | null;
  period_end: string | null;
  days_covered: number;
  year_known: boolean;
  truncated: boolean;
  months_seen: number;
  complete_months: number;
  dated_share: number;
  classified_share: number;
  reliable: boolean;
  outflow_in_period: number;
  income_in_period: number;
  typical_monthly_income: number | null;
  typical_total_outflow: number | null;
  typical_living_spend: number | null;
  typical_housing_spend: number | null;
  typical_debt_spend: number | null;
  typical_savings_transfers: number | null;
  typical_unclassified_spend: number | null;
}

export interface ExplanationContent {
  title: string;
  summary: string;
  key_reasons: string[];
  next_step: string | null;
}

export interface ResultsResponse {
  session_id: string;
  questionnaire: QuestionnaireAnswers;
  scoring: ScoringResult | null;
  explanation: ExplanationContent | null;
  statement_profile: StatementProfile | null;
}

export interface ExplanationResponse {
  session_id: string;
  // False when the LLM was unavailable and fallback copy was used; the
  // content is worth showing either way
  generated: boolean;
  explanation: ExplanationContent;
}

// Results chat. Sources name the result-page sections an answer draws on
export type AskSource = "verdict" | "checks" | "dayone" | "monthly" | "payoff" | "rates" | "loan" | "factors";

export interface AskTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AskAnswer {
  text: string;
  working: { label: string; value: string; total: boolean }[];
  sources: AskSource[];
}

export interface AskResponse {
  session_id: string;
  // False when the app's own answer was used instead of the AI's
  generated: boolean;
  answer: AskAnswer;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

function shouldRetry(status: number): boolean {
  return status === 0 || status === 503 || status === 504;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let lastError: ApiError | null = null;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const response = await fetch(`${BASE_URL}${path}`, init);
      if (response.ok) {
        return response.json() as Promise<T>;
      }

      let detail = `Request failed (${response.status})`;
      try {
        const body = await response.json();
        if (typeof body.detail === "string") detail = body.detail;
      } catch {
        // Keep the generic message
      }
      lastError = new ApiError(response.status, detail);
    } catch {
      lastError = new ApiError(
        0,
        "The server is waking up. Please wait a moment and try again."
      );
    }

    if (!lastError || !shouldRetry(lastError.status) || attempt === RETRY_DELAYS_MS.length) {
      break;
    }
    await wait(RETRY_DELAYS_MS[attempt]);
  }

  throw lastError ?? new ApiError(0, "Something went wrong. Please try again.");
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function submitQuestionnaire(answers: SessionAnswers): Promise<string> {
  const payload = {
    net_monthly_income: answers.net_monthly_income,
    living_arrangement: answers.living_arrangement,
    current_housing_cost: answers.current_housing_cost,
    liquid_savings: answers.liquid_savings,
    purchase_price: answers.purchase_price,
    monthly_living_expenses: answers.monthly_living_expenses,
    debts: answers.debts.map((debt) => ({
      debt_type: debt.debt_type,
      monthly_repayment: debt.monthly_repayment,
      remaining_months: debt.remaining_months,
      ongoing: debt.ongoing,
    })),
    location: answers.location.trim() || null,
    gross_monthly_income: answers.gross_monthly_income,
    first_time_buyer: answers.first_time_buyer,
    property_type: answers.property_type,
    monthly_levy: answers.monthly_levy ?? 0,
    monthly_rates: answers.monthly_rates,
    employment_type: answers.employment_type,
    time_horizon_years: answers.time_horizon_years,
    max_rent_utilities: answers.max_rent_utilities,
    rate_rise_response: answers.rate_rise_response,
  };
  const out = await postJson<{ session_id: string }>("/questionnaire", payload);
  return out.session_id;
}

export async function uploadStatement(sessionId: string, file: File): Promise<void> {
  const form = new FormData();
  form.append("session_id", sessionId);
  form.append("file", file);
  await request("/documents/upload", { method: "POST", body: form });
}

export function classify(sessionId: string): Promise<unknown> {
  return postJson("/classify", { session_id: sessionId });
}

export function score(sessionId: string): Promise<ScoringResult> {
  return postJson<ScoringResult>("/score", { session_id: sessionId });
}

export function explain(sessionId: string): Promise<ExplanationResponse> {
  return postJson<ExplanationResponse>("/explain", { session_id: sessionId });
}

export function ask(sessionId: string, question: string, history: AskTurn[]): Promise<AskResponse> {
  // The backend takes the last 6 turns of up to 2 000 characters each
  const recent = history.slice(-6).map((turn) => ({ ...turn, content: turn.content.slice(0, 2000) }));
  return postJson<AskResponse>("/ask", { session_id: sessionId, question, history: recent });
}

export function getResults(sessionId: string): Promise<ResultsResponse> {
  return request<ResultsResponse>(`/results/${sessionId}`);
}
