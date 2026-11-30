// How the verdict is calculated; mirrors backend/app/services/decision_engine.py
// Rates, fees and assumptions come from the backend's /rates, the same settings the engine uses

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CalendarRange,
  FileUp,
  HousePlus,
  Landmark,
  Lock,
  Minus,
  Plus,
  ReceiptText,
  ScanText,
  Sparkles,
  Tags,
  TrendingUp,
  Wallet,
} from "lucide-react";
import SitePage from "@/components/site/SitePage";
import { FACTOR_LABELS, getRates, type Rates } from "@/lib/api-client";
import { longDate, randFormat, rateFormat } from "@/lib/format";

export const metadata: Metadata = { title: "Methodology · Buy or Rent Advisor" };

// Non-breaking spaces keep an amount on one line; cents are kept when a fee has them (R 6 037.50)
const rand = (value: number) => {
  const cents = Math.round((value % 1) * 100);
  return (randFormat(Math.trunc(value)) + (cents ? `.${String(cents).padStart(2, "0")}` : "")).replace(/ /g, " ");
};
const pct = (share: number) => `${Number((share * 100).toFixed(2))}%`;

// The home page's worked example, from compute_score at prime 10.75% (recompute if the rates change):
// price 1 150 000, savings 180 000, take-home 65 000, gross 89 700, living 22 000, rent 12 500, 7 years
const EXAMPLE = {
  price: "R 1 150 000",
  savings: "R 180 000",
  bond: "R 1 049 238.50",
  costs: [
    ["Transfer duty", "", "R 0.00"],
    ["Attorney fee, transfer", "on the price, with VAT", "R 32 654.25"],
    ["Attorney fee, bond", "on the bond, with VAT", "R 32 654.25"],
    ["FICA checks and sundries", "both deeds, with VAT", "R 4 312.50"],
    ["Deeds Office fees", "both deeds, with lodgement", "R 3 580.00"],
    ["Bank initiation fee", "", "R 6 037.50"],
  ],
  upfront: "R 79 238.50",
  deposit: "R 100 761.50",
  buyLeft: "R 30 650",
  rentLeft: "R 30 500",
  stressRise: "R 1 454",
  stressRepayment: "R 12 106",
  breakEven: 3,
};

const TOC = [
  { id: "upfront", label: "Cash you need upfront to buy" },
  { id: "monthly", label: "Money left each month if you buy or rent" },
  { id: "statement", label: "How we handle your bank statement" },
  { id: "checks", label: "Bond approval, rate-rise and subsidy checks" },
  { id: "break-even", label: "Years until buying beats renting" },
  { id: "score", label: "How your score is calculated" },
  { id: "verdict", label: "How your score becomes a verdict" },
  { id: "ai", label: "What AI does and doesn't do" },
  { id: "excluded", label: "Costs we don't include" },
];

const SCORING: Record<string, string> = {
  disposable_income: "What's left each month if you buy, as a share of your take-home pay (0 to 100%).",
  time_horizon: "Rises steadily from 0 for a stay of a year or less to 100 for six years or more.",
  employment: "Permanent scores 100; contract and self-employed score 50, because banks treat that income as less certain.",
  rate_rise_comfort: "If your repayment rose by R 1 000: covering it scores 100, cutting back 50, struggling 0.",
};
const WEIGHT_CLASS = ["w1", "w2", "w3", "w4"];

// "Up to R100 000", "R100 001 – R500 000", "Above R5 000 000"
function range(lower: number, upper: number | null): string {
  if (upper === null) return `Above ${rand(lower)}`;
  if (lower === 0) return `Up to ${rand(upper)}`;
  return `${rand(lower + 1)} – ${rand(upper)}`;
}

// Pair each band's upper bound with the previous band's, as its lower bound
function withLower<T extends unknown[]>(rows: [number | null, ...T][]): [number, number | null, ...T][] {
  return rows.map((row, i) => [i === 0 ? 0 : (rows[i - 1][0] as number), ...row]);
}

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="sp-sec" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>
        <span className="n">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function FeeTable({ title, note, open, children }: { title: string; note: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open}>
      <summary>
        <span>
          {title}
          <small>{note}</small>
        </span>
        <Plus className="ic" aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}

function FeeTables({ rates }: { rates: Rates }) {
  return (
    <div className="tables">
      <FeeTable title="Transfer duty" note="SARS" open>
        <div className="tbl-wrap">
          <table className="num">
            <thead><tr><th>Purchase price</th><th>Duty</th></tr></thead>
            <tbody>
              {withLower(rates.transfer_duty).map(([lower, upper, base, rate]) => (
                <tr key={lower}>
                  <td>{range(lower, upper)}</td>
                  <td>{rate === 0 ? "No duty" : `${base ? `${rand(base)} + ` : ""}${pct(rate)} of the amount above ${rand(lower)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FeeTable>
      <FeeTable title="Attorney fees" note="Law Society guideline, before VAT">
        <div className="tbl-wrap">
          <table className="num">
            <thead><tr><th>Price or bond</th><th>Fee</th></tr></thead>
            <tbody>
              {rates.conveyancing_fees.map(([upper, base, lower, step, perStep]) => (
                <tr key={lower}>
                  <td>{range(lower, upper)}</td>
                  <td>{perStep ? `${rand(base)} + ${rand(perStep)} per ${rand(step)} or part of it above ${rand(lower)}` : rand(base)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </FeeTable>
      <FeeTable title="Deeds Office fees" note={`plus ${rand(rates.deeds_lodgement_fee)} lodgement each`}>
        <div className="tbl-wrap pair-tables">
          <table className="num">
            <thead><tr><th>Value</th><th className="r">Registering the transfer</th></tr></thead>
            <tbody>
              {withLower(rates.deeds_transfer_fees).map(([lower, upper, fee]) => (
                <tr key={lower}><td>{range(lower, upper)}</td><td className="r">{rand(fee)}</td></tr>
              ))}
            </tbody>
          </table>
          <table className="num">
            <thead><tr><th>Bond</th><th className="r">Registering the bond</th></tr></thead>
            <tbody>
              {withLower(rates.deeds_bond_fees).map(([lower, upper, fee]) => (
                <tr key={lower}><td>{range(lower, upper)}</td><td className="r">{rand(fee)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </FeeTable>
    </div>
  );
}

export default async function MethodologyPage() {
  const rates = await getRates();
  const p = rates?.projection;
  const term = rates?.bond_term_years ?? 20;
  const prime = rates ? `${rateFormat(rates.prime_rate)} (checked ${longDate(rates.prime_checked)})` : "the current prime lending rate";

  return (
    <SitePage
      current="methodology"
      title="How we reach a verdict"
      intro="Fixed rules turn your numbers into a result. The same answers always give the same result. AI only writes the explanation you read afterwards."
      keys={[
        { label: "Prime lending rate", value: rates ? rateFormat(rates.prime_rate) : "Unavailable" },
        { label: "Bond term", value: <>{term} <small>years</small></> },
        { label: "Score that leans buy", value: "Above 55" },
        { label: "Score that leans rent", value: "Below 45" },
      ]}
      toc={TOC}
    >
      <Section id="upfront" n={1} title="Cash you need upfront to buy the home">
        <p>
          Buying a home costs more than the deposit. These once-off costs come out of your savings first, and only
          what&apos;s left becomes your deposit. If your savings don&apos;t cover them, buying isn&apos;t possible yet
          and the result is <strong>Rent</strong>, with the shortfall shown.
        </p>
        <dl className="defs">
          <div>
            <dt>Transfer duty</dt>
            <dd>
              SARS rates in force since 1 April 2025, unchanged for 2026/27. Homes up to{" "}
              {rates ? rand(rates.transfer_duty[0][0] as number) : "R 1 210 000"} pay none.
            </dd>
          </div>
          <div>
            <dt>Attorney fees</dt>
            <dd>
              One for the transfer (on the price) and one for registering the bond (on the bond), from the Law
              Society&apos;s conveyancing fee guideline effective 1 July 2026, plus VAT. Your attorney may charge
              differently.
            </dd>
          </div>
          <div>
            <dt>FICA checks and sundries</dt>
            <dd>
              {rates
                ? `${rand(rates.fica_fee_per_person)} for identity (FICA) checks per buyer, from the same guideline, and ${rand(rates.attorney_sundries)} for postage, electronic lodging and searches, our assumption from typical quotes. Both plus VAT, for each deed.`
                : "Identity (FICA) checks and sundries for each deed, plus VAT."}
            </dd>
          </div>
          <div>
            <dt>Deeds Office fees</dt>
            <dd>
              The schedule from 1 April 2026, for the transfer and for the bond, plus a{" "}
              {rates ? rand(rates.deeds_lodgement_fee) : "small"} lodgement fee for each.
            </dd>
          </div>
          <div>
            <dt>Bank initiation fee</dt>
            <dd>
              {rates ? rand(rates.bank_initiation_fee) : "The legal maximum"}, the most the National Credit Act allows on
              a home loan, including VAT.
            </dd>
          </div>
        </dl>

        <div className="receipt num">
          <div className="receipt-head">
            <p>Example: upfront cash for a {EXAMPLE.price} home, with {EXAMPLE.savings} saved</p>
            <span>Same example as the home page</span>
          </div>
          <ul>
            {EXAMPLE.costs.map(([name, note, amount]) => (
              <li key={name}>
                <span>
                  {name}
                  {note && <em>{note}</em>}
                </span>
                <b>{amount}</b>
              </li>
            ))}
            <li className="sum">
              Total cash needed upfront<b>{EXAMPLE.upfront}</b>
            </li>
          </ul>
          <p className="left">
            <span>Savings left over for the deposit</span>
            <b>{EXAMPLE.deposit}</b>
          </p>
        </div>

        {rates ? <FeeTables rates={rates} /> : <p>The fee tables can&apos;t be loaded right now.</p>}
      </Section>

      <Section id="monthly" n={2} title="Money left each month if you buy or rent">
        <p>We work out how much you would have left each month if you bought, and if you rented.</p>
        <div className="formulas num">
          <div className="formula">
            <h3><Landmark className="ic" aria-hidden="true" />Left each month if you buy</h3>
            <ul>
              <li className="start">Take-home pay</li>
              {["Living costs", "Debt repayments", "Bond repayment", "Bank fee, levy and rates", "Upkeep"].map((item) => (
                <li key={item}><Minus className="ic" aria-hidden="true" />{item}</li>
              ))}
            </ul>
            <p className="eg">In the example<b>{EXAMPLE.buyLeft}</b></p>
          </div>
          <div className="formula">
            <h3><Wallet className="ic" aria-hidden="true" />Left each month if you rent</h3>
            <ul>
              <li className="start">Take-home pay</li>
              {["Living costs", "Debt repayments", "Rent for a home like the one you'd buy"].map((item) => (
                <li key={item}><Minus className="ic" aria-hidden="true" />{item}</li>
              ))}
            </ul>
            <p className="eg">In the example<b>{EXAMPLE.rentLeft}</b></p>
          </div>
        </div>
        <h3>Figures we assume in the monthly calculation</h3>
        <dl className="defs">
          <div><dt>Bond</dt><dd>The purchase price minus your deposit, repaid over {term} years at the prime lending rate, currently {prime}.</dd></div>
          <div><dt>Bank fee</dt><dd>{rates ? rand(rates.bank_service_fee) : "The legal maximum"} a month, the most the National Credit Act allows, including VAT.</dd></div>
          <div>
            <dt>Levy and rates</dt>
            <dd>
              The amounts you give us. If you leave rates blank, we use {rates ? pct(rates.rates_fallback_share) : "a small share"} of
              the price a year and say it&apos;s an estimate, because rates differ between municipalities.
            </dd>
          </div>
          <div><dt>Upkeep</dt><dd>{rates ? pct(rates.maintenance_share) : "1%"} of the purchase price a year, spread across 12 months.</dd></div>
          <div>
            <dt>Debt and living costs</dt>
            <dd>The amounts you give us. A bank statement can raise them, as explained in <a href="#statement">section 3</a>.</dd>
          </div>
        </dl>
      </Section>

      <Section id="statement" n={3} title="How we handle your bank statement">
        <p>Adding a statement is optional. It lets us check your answers against what actually goes in and out of your account.</p>
        <ol className="flow">
          <li>
            <FileUp className="ic" aria-hidden="true" />
            <div><h3>You upload a PDF statement</h3><p>The file is held in temporary storage only while it&apos;s read, then deleted straight away.</p></div>
          </li>
          <li>
            <ScanText className="ic" aria-hidden="true" />
            <div><h3>We read each transaction</h3><p>Azure AI Document Intelligence pulls out each transaction&apos;s date, description and amount, and the period the statement covers.</p></div>
          </li>
          <li>
            <Tags className="ic" aria-hidden="true" />
            <div>
              <h3>We sort transactions into categories</h3>
              <p>Our own rules match merchant names and keywords, and money coming in counts as income. Only descriptions the rules can&apos;t place, at most 8 per statement, are sent to AI to label.</p>
            </div>
          </li>
          <li>
            <CalendarRange className="ic" aria-hidden="true" />
            <div>
              <h3>We work out a typical month</h3>
              <p>We take the median across complete 30-day stretches of the statement, so one unusual month doesn&apos;t skew it. A statement shorter than 30 days, or with too few dated rows, isn&apos;t used.</p>
            </div>
          </li>
        </ol>
        <p className="cats">
          <span>The categories</span>Income, housing, transport, debt repayments, essential living, non-essential spending, savings transfers
        </p>
        <h3>What your statement can change</h3>
        <dl className="defs">
          <div>
            <dt>Living costs</dt>
            <dd>
              We compare everything you spend in a typical month, apart from transfers to savings, with the living costs,
              debt repayments and current housing cost you told us. If you spend more than 15% above that, the difference
              is added to your living costs.
            </dd>
          </div>
          <div><dt>Debt repayments</dt><dd>We use the higher of what you told us and what the statement shows.</dd></div>
          <div><dt>Income</dt><dd>Only checked. We tell you if it&apos;s more than 15% away from what you told us, but it never changes the result.</dd></div>
        </dl>
        <p className="note">
          <Lock className="ic" aria-hidden="true" />
          <span>
            The transactions are deleted with the rest of your session after 2 hours.{" "}
            <Link href="/privacy">What happens to your data</Link>
          </span>
        </p>
      </Section>

      <Section id="checks" n={4} title="Bond approval, rate-rise and subsidy checks">
        <p>These are shown beside the result. The first two use your gross household income, if you give it.</p>
        <div className="checks num">
          <div className="check">
            <Landmark className="ic" aria-hidden="true" />
            <h3>Likely bond approval</h3>
            <p>Banks usually keep the repayment within this share of gross income.</p>
            <p className="fig">{rates ? pct(rates.bank_repayment_limit) : "30%"}<small>of gross income</small></p>
          </div>
          <div className="check">
            <TrendingUp className="ic" aria-hidden="true" />
            <h3>Repayment if rates rise</h3>
            <p>Your repayment if prime went up by {rates?.rate_stress_points ?? 2} percentage points.</p>
            <p className="fig">+{EXAMPLE.stressRise}<small>a month in the example, to {EXAMPLE.stressRepayment}</small></p>
          </div>
          <div className="check">
            <HousePlus className="ic" aria-hidden="true" />
            <h3>First Home Finance subsidy</h3>
            <p>Whether you may qualify for the government subsidy. Your bank or the subsidy office confirms the amount.</p>
            {rates && (
              <p className="fig">{rand(rates.first_home_finance_income_limit)}<small>household income limit a month</small></p>
            )}
          </div>
        </div>
      </Section>

      <Section id="break-even" n={5} title="How many years until buying beats renting">
        <p>
          Buying costs a lot up front and builds equity slowly, so it can take years to come out ahead. Year by year, we
          compare what you would have if you bought (the home&apos;s value after selling costs, less the bond) with what
          you would have if you rented (your savings invested, plus or minus the monthly difference). The year buying
          moves ahead is your <strong>break-even year</strong>.
        </p>
        {p && (
          <div className="assume num">
            <div><b>{pct(p.house_price_growth)}</b><span>Home prices rise a year</span></div>
            <div><b>{pct(p.rent_growth)}</b><span>Rent rises a year</span></div>
            <div><b>{pct(p.owner_cost_growth)}</b><span>Levy, rates and upkeep rise a year</span></div>
            <div><b>{pct(p.investment_return)}</b><span>Invested savings earn a year</span></div>
            <div><b>{pct(p.selling_costs_share)}</b><span>Selling costs, of the price</span></div>
            <div><b>{p.years}</b><span>Years we look ahead</span></div>
          </div>
        )}
        <p className="note">
          <CalendarClock className="ic" aria-hidden="true" />
          <span>These are fixed assumptions, not forecasts. In the example, buying moves ahead in year {EXAMPLE.breakEven}.</span>
        </p>
      </Section>

      <Section id="score" n={6} title="How your score out of 100 is calculated">
        <p>Four factors each get a score from 0 to 100. Each is multiplied by its weight, and the results add up to your overall score.</p>
        <div className="split num" aria-hidden="true">
          {FACTOR_LABELS.map(([key, , weight], i) => (
            <i key={key} className={WEIGHT_CLASS[i]} style={{ flex: weight }}>{weight}%</i>
          ))}
        </div>
        <ul className="factors num">
          {FACTOR_LABELS.map(([key, label, weight], i) => (
            <li key={key}>
              <span className="nm"><i className={WEIGHT_CLASS[i]} />{label}</span>
              <span className="how">{SCORING[key]}</span>
              <span className="wt">{weight}%</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="verdict" n={7} title="How your score becomes a Buy, Rent or Either way verdict">
        <div className="scale num">
          <div className="v-track"><span className="rent">Rent</span><span className="mid">Either way</span><span className="buy">Buy</span></div>
          <div className="sp-ticks"><span style={{ left: 0 }}>0</span><span style={{ left: "45%" }}>45</span><span style={{ left: "55%" }}>55</span><span style={{ left: "100%" }}>100</span></div>
        </div>
        <h3>Situations that decide the verdict before the score</h3>
        <ol className="order">
          <li><span>If you would run short every month whether you buy or rent, the result is <strong>Could go either way</strong>, with low strength.</span></li>
          <li><span>If your savings don&apos;t cover the cash needed upfront, the result is <strong>Rent</strong>, with high strength.</span></li>
          <li><span>If buying leaves you short each month but renting doesn&apos;t, the result is <strong>Rent</strong>, with high strength.</span></li>
        </ol>
        <h3>Checks a Buy verdict must pass</h3>
        <p className="para">A strong score can&apos;t outvote the money. A Buy score is checked for three objections:</p>
        <div className="objections">
          <ul>
            <li>buying leaves you less than 40% of your take-home pay</li>
            <li>renting leaves you more than 10% of your take-home pay better off each month</li>
            <li>buying doesn&apos;t pay off within the time you plan to stay</li>
          </ul>
          <div className="outcome">
            <div>No objections<b>Buy</b></div>
            <div>One objection<b>Either way</b></div>
            <div>Two or more<b>Rent</b></div>
          </div>
        </div>
        <p className="para">A middle score with both of the first two objections also becomes Rent.</p>
        <h3>How the strength of your result is measured</h3>
        <p className="para">Strength measures how far your score sits from the midpoint of 50. It isn&apos;t a statistical confidence level.</p>
        <div className="str-bar" aria-hidden="true">
          {["s4", "s3", "s2", "s1", "s2", "s3", "s4"].map((s, i) => <i key={i} className={s} />)}
        </div>
        <div className="sp-ticks num" aria-hidden="true">
          {[0, 25, 50, 75, 100].map((t) => <span key={t} style={{ left: `${t}%` }}>{t}</span>)}
        </div>
        <p className="str-key">
          <span><i className="s1" />Low, within 5</span>
          <span><i className="s2" />Moderate, within 15</span>
          <span><i className="s3" />Moderate-high, within 25</span>
          <span><i className="s4" />High, further out</span>
        </p>
      </Section>

      <Section id="ai" n={8} title="What AI does and doesn't do">
        <div className="ai on-dark">
          <Image src="/images/glasshouse/d1-interior.jpg" alt="" fill sizes="(max-width: 1040px) 100vw, 760px" className="ai-img" />
          <div className="gloss g-dark">
            <p className="ai-h">Rules decide. AI explains.</p>
            <dl>
              <div>
                <dt><ReceiptText className="ic" aria-hidden="true" />Sorting transactions</dt>
                <dd>If you add a bank statement, our own rules sort most transactions. AI only labels descriptions the rules don&apos;t recognise.</dd>
              </div>
              <div>
                <dt><Sparkles className="ic" aria-hidden="true" />Explaining your result</dt>
                <dd>AI writes the plain-language summary on your results page. It can&apos;t change the verdict or any figure, and an explanation that quotes an amount we didn&apos;t calculate is thrown away.</dd>
              </div>
            </dl>
          </div>
        </div>
      </Section>

      <Section id="excluded" n={9} title="Costs and situations we don't include">
        <ul className="excl">
          {[
            "Moving costs, furniture and repairs before you move in",
            "Home and life insurance, and building insurance on a freehold home",
            "Tax, and interest-rate changes beyond the rate-rise check",
            "Banks registering a bond for more than the loan, which can push fees into a higher band",
            "The subsidy amount from First Home Finance, which only the subsidy office can confirm",
          ].map((item) => (
            <li key={item}><Minus className="ic" aria-hidden="true" />{item}</li>
          ))}
        </ul>
        <div className="end">
          <p>This is a decision aid, not financial advice. Speak to a registered adviser or your bank before committing to a home loan.</p>
          <Link className="btn btn-dark" href="/assessment/1">
            Start your assessment
            <ArrowRight className="ic" aria-hidden="true" />
          </Link>
        </div>
      </Section>
    </SitePage>
  );
}
