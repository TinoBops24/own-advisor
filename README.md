# Buy or Rent Advisor

A South African decision aid that compares the monthly cash flow of buying and
renting. A deterministic four-factor model produces a buy, rent, or marginal
verdict; an optional LLM explains that result but never changes it.

## Stack

- **Backend**: FastAPI, Pydantic v2, SQLAlchemy, Azure SQL
- **Frontend**: Next.js and Tailwind CSS
- **Extraction**: Azure AI Document Intelligence
- **Explanation**: provider-agnostic LLM client

## Running locally

```text
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

```text
cd frontend
npm install
npm run dev
```

Backend tests use `python -m pytest`; the frontend production check is
`npm run build`. Configuration comes from `backend/.env`. Without a database
URL, data routes return 503.

## Financial calculations

All income calculations use net monthly income.

### Bond repayment

The standard amortising-loan formula is retained:

```text
payment = P × r × (1 + r)^n / ((1 + r)^n − 1)

P = purchase price − deposit
r = annual interest rate / 12 / 100
n = bond term in months
```

The deposit cannot exceed the purchase price. The configured defaults are
prime plus the configured margin over a 20-year term.

### Monthly cash flow

```text
declared debt = sum of declared monthly debt repayments
statement debt = Σ per distinct debt debit order (median amount per occurrence)
monthly debt = max(declared debt, statement debt)

declared outflow = declared living expenses + monthly debt + current housing cost
observed outflow = typical monthly money out on the statement, excluding
                   transfers to savings and investments
unexplained outflow = observed outflow − declared outflow, when positive and
                      more than 15% of declared outflow
effective living expenses = declared living expenses + unexplained outflow

maintenance = purchase price × 1% / 12
base cash = net income − effective living expenses − monthly debt
buy money left = base cash − bond repayment − maintenance
rent money left = base cash − affordable rent and utilities
difference = buy money left − rent money left
```

The statement debt estimate is an invented rule: a statement can cover several
months, so each distinct debt debit order counts once at its median amount
rather than being summed across every month it appears in. Using the higher of
declared and observed debt means under-declaring cannot flatter the verdict.

### Outflow reconciliation (invented rule)

The statement is not asked *what* the money was spent on. Real statements are
full of cash withdrawals and person-to-person transfers that no classifier can
attribute, yet that money still left the account and is not available for a
bond. So the statement is asked a question it can always answer: **does the
money leaving the account match what the user said they spend?**

Money that left and did not come back is unavailable regardless of its purpose,
so a material positive gap is added to living expenses. Understating spending
therefore cannot flatter the verdict. Three details make the comparison fair:

- **Current housing cost sits on the declared side.** Rent paid in cash or by
  transfer to a landlord is unattributable, so without this it would inflate
  the gap and then be charged again as the bond. Declaring it cancels it out.
- **Debt uses the effective figure** (already raised by the statement debt rule
  above), so an under-declared debit order is not counted twice.
- **Savings and investment transfers are excluded from money out.** That money
  is still the user's and could be redirected to a bond, so counting it as
  spending would penalise saving.

The 15% materiality threshold keeps ordinary month-to-month variation from
moving a verdict. It is this project's own calibration, not an external
standard.

Current housing cost never enters the cash-flow maths: buying replaces it with
the bond and renting replaces it with the target rent, so subtracting it would
charge housing twice. It grounds the comparison shown to the user and anchors
the reconciliation above.

Living expenses exclude housing and debt so neither is counted twice. The 1%
maintenance allowance is a disclosed minimum and excludes property-specific
rates, levies, insurance, and utilities.

### Debt tenure

Debt tenure is explanatory and does not receive a separate score:

```text
weighted remaining months =
Σ(monthly repayment × remaining months) / Σ(monthly repayment)
```

- short: 12 months or less
- medium: 13–60 months
- long: more than 60 months
- ongoing: revolving debt without a fixed end date

When a statement shows a higher monthly debt estimate than the questionnaire
declares, the higher figure feeds the cash-flow maths, and an undeclared-debt
warning is shown when no debt was declared at all.

## Four-factor score

Each factor is normalized to 0–100. `clamp` limits a value to that range while
the underlying rand cash-flow amount remains allowed to be negative.

| Factor | Weight | Score |
|---|---:|---|
| Disposable income | 40% | clamp(buy money left / net income × 100) |
| Time horizon | 25% | under 3 years = 0; 3 to under 6 = 50; 6+ = 100 |
| Job and city stability | 25% | no = 0; yes = 100 |
| Risk appetite | 10% | (answer − 1) / 4 × 100 |

```text
composite = Σ(factor score × factor weight)
```

Recommendation strength reuses the score's distance from the neutral midpoint:
low at 0–5 points, moderate at over 5–15, moderate-high at over 15–25, and high
beyond 25. A cash-flow safety override is high when renting remains viable and
buying does not, or low when neither scenario fits. It is explicitly not a
statistical confidence measure.

- above 55: **buy**
- below 45: **rent**
- 45–55 inclusive: **marginal**

Safety rules override the composite where necessary. Negative buy cash with
non-negative rent cash produces rent. When both scenarios are negative, the
verdict is marginal and the explanation states that neither stated option fits
the current budget. Marginal results also show which scenario leaves more cash.

### Affordability gate (invented rule)

Affordability cannot be outvoted by the commitment factors. Two signals are
checked wherever the composite alone would not already produce rent:

- disposable income scores below 40 (the red band), and
- renting leaves more cash each month by more than 10% of net income.

When the composite favours buying (over 55) and either signal holds, the
verdict is gated: rent (moderate-high strength) if both signals hold, marginal
(low strength) if only one does. The same two signals are also checked
symmetrically inside the marginal band (45–55): if both hold there too, the
verdict resolves to rent (moderate-high strength) rather than staying
marginal, since a composite that is merely undecided should not outrank
affordability numbers that clearly are not. A marginal composite with only one
signal, or neither, still returns marginal.

Gated results carry `affordability_gated: true` so the dashboard and the
explanation can say affordability figures, not the composite alone, decided
the verdict. The 40-point and 10% thresholds are this project's own
calibration, not an external standard.

## Statement analysis

Statement upload is optional. The statement exists to verify the single most
important input — how much money actually leaves the account each month — and
nothing else. It is deliberately not a spending dashboard: category shares do
not tell anyone whether to buy or rent, so they are not shown.

The classifier (merchant references, MCCs, keywords, fuzzy matching, and an
optional LLM fallback) is used to separate debt, housing and savings from the
rest. Its tier confidences are metadata and never enter the financial score.

### Statement period

Statements state their period in the header, and it is read from the document
text. This gives the real year for rows that omit one (many print only
"04 Nov"), and it exposes truncation: when the header states a longer period
than the rows actually extracted, pages were lost and the statement cannot be
trusted to describe the whole period.

Coverage is always computed from the rows actually extracted, never from the
header, because a truncated statement would otherwise claim months it never
provided. A year is only ever displayed when the statement gave us one.

### Statement profile (invented rules)

Dated debit rows are bucketed into rolling 30-day windows from the first
transaction, because statements follow a billing cycle rather than calendar
months.

- A window counts only when the statement spans it fully, so a partial trailing
  stretch cannot understate the typical figures.
- Typical monthly figures are the median across complete windows, so one
  unusual month does not distort the advice.
- Money out is every debit except savings and investment transfers.
- A statement is **reliable**, meaning it may adjust affordability, when it has
  at least one complete 30-day window, at least 80% of spend is dated, and it
  is not truncated. One month is the gate because a single month is the
  statement people actually download.
- **Classification quality is deliberately not a gate.** The reconciliation
  compares total money out against what was declared, which needs no categories
  at all. Gating on it would discard exactly the statements — those full of cash
  withdrawals and person-to-person transfers — where undeclared outflow is
  largest.

Below one complete window there is no typical month to report, so the panel
shows what left the account over the period actually covered and says why it
could not estimate a month. Nothing is ever left as an unexplained blank.

## Data retention

Sessions, debts, classified transactions, and scores are purged after 24 hours.
Uploaded PDFs are transient and deleted immediately after extraction.

This is a transparent decision aid, not financial advice or a home-loan
approval calculator.
