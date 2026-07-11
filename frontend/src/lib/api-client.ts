// Typed client for the FastAPI backend. Shapes mirror the Pydantic models.

import { SessionAnswers } from "./questions";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export type Verdict = "buy" | "rent" | "marginal";
export type ConfidenceBand = "low" | "moderate" | "moderate-high" | "high";
export type Category =
  | "housing_cost"
  | "transport"
  | "debt_servicing"
  | "non_essential"
  | "savings_transfer"
  | "uncategorised";

export interface FactorScores {
  income_stability: number;
  time_horizon: number;
  savings_capacity: number;
  debt_ratio: number;
  risk_appetite: number;
}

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
  affordability_score: number;
  confidence_band: ConfidenceBand;
  factor_scores: FactorScores;
  bond: BondFigures;
  monthly_debt_service: number;
  debt_service_ratio: number;
  rent_vs_bond_gap: number;
}

export interface ClassifiedTransaction {
  description: string;
  amount: number;
  category: Category;
  confidence: number;
  source_tier: string;
  recurring?: boolean;
}

export interface ResultsResponse {
  session_id: string;
  scoring: ScoringResult | null;
  explanation: string | null;
  transactions: ClassifiedTransaction[] | null;
  totals_by_category: Record<Category, number> | null;
}

export interface ExplanationResponse {
  session_id: string;
  generated: boolean;
  explanation: string;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {
      // Keep the generic message.
    }
    throw new ApiError(response.status, detail);
  }
  return response.json() as Promise<T>;
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function submitQuestionnaire(answers: SessionAnswers): Promise<string> {
  // Assumption: the boolean Q6 toggle maps to the backend's 1-5 scale as
  // 5 (fully settled) or 1 (likely to move). Flagged per the frontend brief.
  const payload = {
    gross_monthly_income: answers.gross_monthly_income,
    liquid_savings: answers.liquid_savings,
    purchase_price: answers.purchase_price,
    monthly_living_expenses: answers.monthly_living_expenses,
    existing_debt_repayment: answers.has_existing_debt ? answers.existing_debt_repayment : 0,
    job_city_stability: answers.job_city_stability ? 5 : 1,
    time_horizon_years: answers.time_horizon_years,
    max_rent_utilities: answers.max_rent_utilities,
    maintenance_buffer: answers.maintenance_buffer ?? false,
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
