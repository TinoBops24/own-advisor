// How the verdict is calculated; mirrors backend/app/services/decision_engine.py

import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { FACTOR_LABELS, getRates } from "@/lib/api-client";
import { longDate, rateFormat } from "@/lib/format";

export const metadata: Metadata = { title: "Methodology · Buy or Rent Advisor" };

export default async function MethodologyPage() {
  const rates = await getRates();
  const prime = rates
    ? `${rateFormat(rates.prime_rate)} (checked ${longDate(rates.prime_checked)})`
    : "the current prime lending rate";

  return (
    <PageShell
      title="How we reach a verdict"
      intro="Fixed rules turn your numbers into a score out of 100. The same answers always give the same result. AI only writes the explanation you read afterwards."
    >
      <h2>1. Your monthly money, two ways</h2>
      <p>We work out how much you would have left each month if you bought, and if you rented.</p>
      <ul>
        <li>
          <strong>Left if buying</strong> = take-home pay − living costs − debt repayments − bond repayment − upkeep
        </li>
        <li>
          <strong>Left if renting</strong> = take-home pay − living costs − debt repayments − the rent and utilities
          you expect to pay
        </li>
      </ul>
      <h3>The assumptions inside those numbers</h3>
      <ul>
        <li>
          <strong>Bond:</strong> the purchase price minus your deposit, repaid over 20 years at the prime lending rate,
          currently {prime}.
        </li>
        <li>
          <strong>Deposit:</strong> we assume all the savings you tell us about go towards the deposit, up to the
          purchase price.
        </li>
        <li>
          <strong>Upkeep:</strong> 1% of the purchase price a year, spread across 12 months.
        </li>
        <li>
          <strong>Debt:</strong> the higher of what you tell us and what your bank statement shows, if you add one.
        </li>
        <li>
          <strong>Living costs:</strong> if your statement shows you spend more than 15% above what you told us, we add
          the difference to your living costs.
        </li>
        <li>
          <strong>Income:</strong> a statement only confirms your income (within 15%). It never changes the score.
        </li>
      </ul>

      <h2>2. Four factors, weighted</h2>
      <p>Each factor gets a score from 0 to 100. The weights below add them up to your overall score.</p>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Factor</th>
              <th>How it&apos;s scored</th>
              <th>Weight</th>
            </tr>
          </thead>
          <tbody>
            {FACTOR_LABELS.map(([key, label, weight]) => (
              <tr key={key}>
                <td>{label}</td>
                <td>{SCORING[key]}</td>
                <td className="tabular-nums">{weight}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>3. From score to verdict</h2>
      <ol>
        <li>If you would run short every month whether you buy or rent, the result is <strong>Could go either way</strong>, with low strength.</li>
        <li>If buying leaves you short but renting doesn&apos;t, the result is <strong>Rent</strong>, with high strength.</li>
        <li>
          Otherwise a score above 55 leans <strong>Buy</strong> and below 45 leans <strong>Rent</strong>. Anything in
          between <strong>could go either way</strong>.
        </li>
      </ol>
      <h3>The affordability check</h3>
      <p>A strong score can&apos;t outvote weak affordability. We look for two warning signs:</p>
      <ul>
        <li>buying leaves you less than 40% of your take-home pay, or</li>
        <li>renting leaves you more than 10% of your take-home pay better off each month.</li>
      </ul>
      <p>
        If a Buy score shows both signs, the result becomes <strong>Rent</strong>. With one sign, it becomes{" "}
        <strong>Could go either way</strong>. A middle score with both signs also becomes Rent.
      </p>
      <h3>How strong the result is</h3>
      <p>
        Strength measures how far your score sits from the midpoint of 50: within 5 points is low, within 15 is
        moderate, within 25 is moderate-high, and further than that is high. It isn&apos;t a statistical confidence
        level.
      </p>

      <h2>4. Where AI comes in</h2>
      <ul>
        <li>
          <strong>Sorting transactions:</strong> if you add a bank statement, our own rules sort most transactions. AI
          only labels descriptions the rules don&apos;t recognise.
        </li>
        <li>
          <strong>Explaining your result:</strong> AI writes the plain-language summary on your results page. It
          can&apos;t change the verdict, the score or any figure.
        </li>
      </ul>

      <h2>5. What we don&apos;t include</h2>
      <p>To keep the result transparent, we leave out things nobody can predict reliably or that depend on a specific deal:</p>
      <ul>
        <li>property price growth and rent increases</li>
        <li>transfer duty, bond registration and moving costs</li>
        <li>what your savings would earn if you kept renting</li>
        <li>tax, insurance and interest-rate changes over the life of the bond</li>
      </ul>
      <p>
        This is a decision aid, not financial advice. Speak to a registered adviser or your bank before committing to
        a home loan. <Link href="/assessment/1">Start your assessment</Link>.
      </p>
    </PageShell>
  );
}

const SCORING: Record<string, string> = {
  disposable_income: "What's left each month if you buy, as a share of your take-home pay (0 to 100%).",
  time_horizon: "Under 3 years scores 0, 3 up to 6 years scores 50, 6 years or more scores 100.",
  job_city_stability: "100 if your job and city are likely to stay put, otherwise 0.",
  risk_appetite: "Your answer from 1 to 5, scored 0, 25, 50, 75 or 100.",
};
