# Buy or Rent Advisor

A stateless web tool for South Africa. A user answers a short questionnaire and
optionally uploads a bank statement (PDF). The system extracts and classifies
transactions, computes a transparent weighted score, returns a deterministic
buy / rent / marginal verdict, and adds a plain-English AI explanation of that
already-computed verdict. The LLM never decides the outcome.

## Stack

- **Backend**: FastAPI (async, Python 3.11+), Pydantic v2, SQLAlchemy on Azure SQL
- **Extraction**: Azure AI Document Intelligence (prebuilt layout, tables only)
- **Explanation**: provider-agnostic LLM client (Cohere by default, swappable via config)
- **Frontend**: Next.js, Tailwind CSS, design tokens from `DESIGN.md`

## Running the backend

```
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Configuration comes from `backend/.env` (gitignored). Without `DATABASE_URL`
the API returns 503 on data routes. API docs live at `/docs`.

Tests:

```
cd backend
python -m pytest
```

## Formulas and assumptions

Every number the tool produces comes from one of the formulas below. Some are
standard finance or SA banking convention; the rest are this project's own
reasoned inventions, marked **[invented]**, and are not derived from any
published financial model.

### Monthly bond repayment — standard

Standard amortising loan formula, SA convention:

```
payment = P × r × (1 + r)^n / ((1 + r)^n − 1)

P = purchase price − deposit
r = annual rate / 12 / 100
n = term in months (20 years = 240)
```

- Rate = prime + margin. Prime **10.50%** verified against SARB on 2026-07-08
  (repo 7.00% after the 28 May 2026 hike, prime = repo + 3.50).
- Margin defaults to 0. Term defaults to 20 years (SA standard).

### Debt service ratio — standard concept

```
ratio = (monthly bond payment + existing monthly debt repayment) / gross monthly income
```

SA banks commonly treat ~30% of gross income as the bond affordability line.
If a classified bank statement shows higher debt repayments than the user
declared, the higher figure is used.

### Affordability score — [invented]

```
affordability = max(0, 100 − ratio × 100)
```

The share of gross income left after debt service. 80 means debt service
consumes 20% of income; 0 means debt service equals or exceeds income.

### Factor scores (0–100 each) — [invented normalisations]

| Factor | Formula |
|---|---|
| income_stability | (answer − 1) / 4 × 100, from the 1–5 "how settled" scale |
| time_horizon | min(years planned / 20-year bond term, 1) × 100 |
| savings_capacity | min(deposit / purchase price, 1) × 100 |
| debt_ratio | max(0, 1 − debt service ratio) × 100 |
| risk_appetite | (answer − 1) / 4 × 100, from the 1–5 risk scale |

Plain proportional maps using only figures already in the model — no hidden
anchor points.

### Composite score and weights — [invented allocation]

```
composite = Σ (weight × factor score)
```

| Factor | Weight |
|---|---|
| income_stability | 0.25 |
| time_horizon | 0.25 |
| savings_capacity | 0.20 |
| debt_ratio | 0.20 |
| risk_appetite | 0.10 |

Own reasoned allocation, not an external standard.

### Verdict bands

- composite > 55 → **buy**
- composite < 45 → **rent**
- 45–55 inclusive → **marginal** ("consider both options")

### Confidence band — [invented]

Distance of the composite score from the 50 midpoint:

| Distance | Band |
|---|---|
| ≤ 5 (the marginal zone) | low |
| ≤ 15 | moderate |
| ≤ 25 | moderate-high |
| > 25 | high |

### Classifier tier confidences — [invented calibration]

The classification waterfall runs exact → prefix → reverse-prefix → fuzzy →
MCC → keyword → LLM fallback; the first acceptable hit wins. Per-tier
confidence values (1.0 exact, 0.95 prefix, 0.85 contains/reverse-prefix,
Jaccard score for fuzzy, 0.75 MCC, per-rule for keywords) are hand-calibrated,
validated by a hand-labelled pytest fixture that fails below 85% accuracy.

## Data retention

Sessions and everything attached to them are purged after 24 hours
(hourly job in the API plus `purge_expired_sessions` in `schema.sql`).
Uploaded statements are held transiently in Blob storage and deleted
immediately after extraction.

## Notes

- Python files use `#` comments (the `//` style from the original coding
  standard is a syntax error in Python; `//` is used in the TypeScript frontend).
- This tool is a transparent decision aid, not financial advice.
