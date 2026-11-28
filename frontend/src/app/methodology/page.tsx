// How the verdict is calculated; mirrors backend/app/services/decision_engine.py
// Figures come from the backend's /rates, the same settings the engine uses

import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { FACTOR_LABELS, getRates, type Rates } from "@/lib/api-client";
import { longDate, randFormat, rateFormat } from "@/lib/format";

export const metadata: Metadata = { title: "Methodology · Buy or Rent Advisor" };

const pct = (share: number) => `${Number((share * 100).toFixed(2))}%`;

// "Up to R100 000", "R100 001 – R500 000", "Above R5 000 000"
function range(lower: number, upper: number | null): string {
  if (upper === null) return `Above ${randFormat(lower)}`;
  if (lower === 0) return `Up to ${randFormat(upper)}`;
  return `${randFormat(lower + 1)} – ${randFormat(upper)}`;
}

// Pair each band's upper bound with the previous band's, as its lower bound
function withLower<T extends unknown[]>(rows: [number | null, ...T][]): [number, number | null, ...T][] {
  return rows.map((row, i) => [i === 0 ? 0 : (rows[i - 1][0] as number), ...row]);
}

function FeeTables({ rates }: { rates: Rates }) {
  return (
    <>
      <details>
        <summary>Transfer duty (SARS)</summary>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr><th>Purchase price</th><th>Duty</th></tr>
            </thead>
            <tbody>
              {withLower(rates.transfer_duty).map(([lower, upper, base, rate]) => (
                <tr key={lower}>
                  <td>{range(lower, upper)}</td>
                  <td>
                    {rate === 0
                      ? "No duty"
                      : `${base ? `${randFormat(base)} + ` : ""}${pct(rate)} of the amount above ${randFormat(lower)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>Attorney fees (Law Society guideline, before VAT)</summary>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr><th>Price or bond</th><th>Fee</th></tr>
            </thead>
            <tbody>
              {rates.conveyancing_fees.map(([upper, base, lower, step, perStep]) => (
                <tr key={lower}>
                  <td>{range(lower, upper)}</td>
                  <td>
                    {perStep
                      ? `${randFormat(base)} + ${randFormat(perStep)} per ${randFormat(step)} or part of it above ${randFormat(lower)}`
                      : randFormat(base)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>Deeds Office fees</summary>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr><th>Value</th><th>Registering the transfer</th></tr>
            </thead>
            <tbody>
              {withLower(rates.deeds_transfer_fees).map(([lower, upper, fee]) => (
                <tr key={lower}><td>{range(lower, upper)}</td><td className="tabular-nums">{randFormat(fee)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr><th>Bond</th><th>Registering the bond</th></tr>
            </thead>
            <tbody>
              {withLower(rates.deeds_bond_fees).map(([lower, upper, fee]) => (
                <tr key={lower}><td>{range(lower, upper)}</td><td className="tabular-nums">{randFormat(fee)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

export default async function MethodologyPage() {
  const rates = await getRates();
  const prime = rates
    ? `${rateFormat(rates.prime_rate)} (checked ${longDate(rates.prime_checked)})`
    : "the current prime lending rate";
  const p = rates?.projection;

  return (
    <PageShell
      title="How we reach a verdict"
      intro="Fixed rules turn your numbers into a result. The same answers always give the same result. AI only writes the explanation you read afterwards."
    >
      <h2>1. Cash on day one</h2>
      <p>
        Buying a home costs more than the deposit. The once-off costs below come out of your savings first, and
        only what&apos;s left becomes your deposit. If your savings don&apos;t cover them, buying isn&apos;t possible
        yet and the result is <strong>Rent</strong>, with the shortfall shown.
      </p>
      <ul>
        <li>
          <strong>Transfer duty:</strong> SARS rates in force since 1 April 2025, unchanged for 2026/27. Homes up to{" "}
          {rates ? randFormat(rates.transfer_duty[0][0] as number) : "R1 210 000"} pay none.
        </li>
        <li>
          <strong>Attorney fees:</strong> one for the transfer (on the price) and one for registering the bond (on the
          bond), from the Law Society&apos;s conveyancing fee guideline effective 1 July 2026, plus VAT. It&apos;s a
          guideline, so your attorney may charge differently.
        </li>
        <li>
          <strong>Attorney costs on each of those:</strong>{" "}
          {rates
            ? `${randFormat(rates.fica_fee_per_person)} for identity (FICA) checks per buyer, from the same guideline, and ${randFormat(rates.attorney_sundries)} for postage, electronic lodging and searches, our assumption from typical quotes. Both plus VAT.`
            : "identity (FICA) checks and sundries, plus VAT."}
        </li>
        <li>
          <strong>Deeds Office fees:</strong> the schedule from 1 April 2026, for the transfer and for the bond, plus a{" "}
          {rates ? randFormat(rates.deeds_lodgement_fee) : "small"} lodgement fee for each.
        </li>
        <li>
          <strong>Bank initiation fee:</strong> {rates ? randFormat(rates.bank_initiation_fee) : "the legal maximum"},
          the most the National Credit Act allows on a home loan, including VAT.
        </li>
      </ul>
      {rates ? <FeeTables rates={rates} /> : <p>The fee tables can&apos;t be loaded right now.</p>}

      <h2>2. Your monthly money, two ways</h2>
      <p>We work out how much you would have left each month if you bought, and if you rented.</p>
      <ul>
        <li>
          <strong>Left if buying</strong> = take-home pay − living costs − debt repayments − bond repayment − bank
          fee − levy − rates − upkeep
        </li>
        <li>
          <strong>Left if renting</strong> = take-home pay − living costs − debt repayments − the rent for a home
          like the one you&apos;d buy
        </li>
      </ul>
      <h3>The assumptions inside those numbers</h3>
      <ul>
        <li>
          <strong>Bond:</strong> the purchase price minus your deposit, repaid over {rates?.bond_term_years ?? 20}{" "}
          years at the prime lending rate, currently {prime}.
        </li>
        <li>
          <strong>Bank fee:</strong> {rates ? randFormat(rates.bank_service_fee) : "the legal maximum"} a month, the
          most the National Credit Act allows, including VAT.
        </li>
        <li>
          <strong>Levy and rates:</strong> the amounts you give us. If you leave rates blank, we use{" "}
          {rates ? pct(rates.rates_fallback_share) : "a small share"} of the price a year and say it&apos;s an
          estimate, because rates differ between municipalities.
        </li>
        <li>
          <strong>Upkeep:</strong> {rates ? pct(rates.maintenance_share) : "1%"} of the purchase price a year, spread
          across 12 months.
        </li>
        <li>
          <strong>Debt:</strong> the higher of what you tell us and what your bank statement shows, if you add one.
        </li>
        <li>
          <strong>Living costs:</strong> if your statement shows you spend more than 15% above what you told us, we add
          the difference to your living costs.
        </li>
        <li>
          <strong>Income:</strong> a statement only confirms your income (within 15%). It never changes the result.
        </li>
      </ul>

      <h2>3. Three checks</h2>
      <p>These are shown beside the result. The first two use your gross household income, if you give it.</p>
      <ul>
        <li>
          <strong>Likely bond approval:</strong> banks usually keep the repayment within{" "}
          {rates ? pct(rates.bank_repayment_limit) : "30%"} of gross income.
        </li>
        <li>
          <strong>If rates rise:</strong> your repayment if prime went up by {rates?.rate_stress_points ?? 2}{" "}
          percentage points.
        </li>
        <li>
          <strong>First Home Finance:</strong> whether you may qualify for the government subsidy for first-time
          buyers, with household income up to{" "}
          {rates ? randFormat(rates.first_home_finance_income_limit) : "the limit"} a month. We don&apos;t estimate the
          amount; your bank or the subsidy office confirms it.
        </li>
      </ul>

      <h2>4. When buying pays off</h2>
      <p>
        Buying costs a lot up front and builds equity slowly, so it can take years to come out ahead. Year by year,
        we compare what you would have if you bought (the home&apos;s value after selling costs, less the bond) with
        what you would have if you rented (your savings invested, plus or minus the monthly difference). The year
        buying moves ahead is your <strong>break-even year</strong>.
      </p>
      {p && (
        <p>
          These are fixed assumptions, not forecasts: home prices rise {pct(p.house_price_growth)} a year, rent{" "}
          {pct(p.rent_growth)}, levy, rates and upkeep {pct(p.owner_cost_growth)}, invested savings earn{" "}
          {pct(p.investment_return)}, and selling costs {pct(p.selling_costs_share)} of the price. We look{" "}
          {p.years} years ahead.
        </p>
      )}

      <h2>5. Four factors, weighted</h2>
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

      <h2>6. From score to verdict</h2>
      <ol>
        <li>If you would run short every month whether you buy or rent, the result is <strong>Could go either way</strong>, with low strength.</li>
        <li>If your savings don&apos;t cover the cash needed on day one, the result is <strong>Rent</strong>, with high strength.</li>
        <li>If buying leaves you short each month but renting doesn&apos;t, the result is <strong>Rent</strong>, with high strength.</li>
        <li>
          Otherwise a score above 55 leans <strong>Buy</strong> and below 45 leans <strong>Rent</strong>. Anything in
          between <strong>could go either way</strong>.
        </li>
      </ol>
      <h3>What a Buy has to pass</h3>
      <p>A strong score can&apos;t outvote the money. A Buy score is checked for three objections:</p>
      <ul>
        <li>buying leaves you less than 40% of your take-home pay,</li>
        <li>renting leaves you more than 10% of your take-home pay better off each month, or</li>
        <li>buying doesn&apos;t pay off within the time you plan to stay.</li>
      </ul>
      <p>
        With no objections the result is <strong>Buy</strong>. One makes it <strong>Could go either way</strong>, and
        two or more make it <strong>Rent</strong>. A middle score with both of the first two also becomes Rent.
      </p>
      <h3>How strong the result is</h3>
      <p>
        Strength measures how far your score sits from the midpoint of 50: within 5 points is low, within 15 is
        moderate, within 25 is moderate-high, and further than that is high. It isn&apos;t a statistical confidence
        level.
      </p>

      <h2>7. Where AI comes in</h2>
      <ul>
        <li>
          <strong>Sorting transactions:</strong> if you add a bank statement, our own rules sort most transactions. AI
          only labels descriptions the rules don&apos;t recognise.
        </li>
        <li>
          <strong>Explaining your result:</strong> AI writes the plain-language summary on your results page. It
          can&apos;t change the verdict or any figure, and an explanation that quotes an amount we didn&apos;t
          calculate is thrown away.
        </li>
      </ul>

      <h2>8. What we don&apos;t include</h2>
      <ul>
        <li>moving costs, furniture and repairs before you move in</li>
        <li>home and life insurance, and building insurance on a freehold home</li>
        <li>tax, and interest-rate changes beyond the rate-rise check</li>
        <li>banks registering a bond for more than the loan, which can push fees into a higher band</li>
        <li>the subsidy amount from First Home Finance, which only the subsidy office can confirm</li>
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
  time_horizon: "Rises steadily from 0 for a stay of a year or less to 100 for six years or more.",
  employment: "Permanent scores 100; contract and self-employed score 50, because banks treat that income as less certain.",
  rate_rise_comfort: "If your repayment rose by R1 000: covering it scores 100, cutting back 50, struggling 0.",
};
