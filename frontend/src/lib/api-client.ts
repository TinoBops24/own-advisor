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
  job_city_stability: number;
  risk_appetite: number;
}

export interface Rates {
  prime_rate: number;
  prime_checked: string; // ISO date
}

// Server-side read of the backend's prime rate; re-fetched hourly, null if the API is unreachable
export async function getRates(): Promise<Rates | null> {
  try {
    const response = await fetch(`${BASE_URL}/rates`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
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
  ["job_city_stability", "Job & city stability", 25],
  ["risk_appetite", "Risk appetite", 10],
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
    job_city_stability: answers.job_city_stability,
    time_horizon_years: answers.time_horizon_years,
    max_rent_utilities: answers.max_rent_utilities,
    risk_appetite: answers.risk_appetite,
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

export function getResults(sessionId: string): Promise<ResultsResponse> {
  return request<ResultsResponse>(`/results/${sessionId}`);
}
