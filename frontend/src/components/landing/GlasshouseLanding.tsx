"use client";

// Glasshouse landing page: photography, glass result card and the worked example's instruments

import Image from "next/image";
import Link from "next/link";
import { CSSProperties, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  ClipboardCheck,
  Clock,
  FileText,
  HousePlus,
  Info,
  Menu,
  Plus,
  ReceiptText,
  User,
  UserX,
} from "lucide-react";
import "@/app/glasshouse.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const START = "/assessment/1";

// Worked example from the decision engine, fixed at prime 10.75% (recompute with compute_score if you change it):
// take-home 65 000, gross 89 700, first-time buyer, price 1 150 000, savings 180 000, living 22 000, rent 12 500,
// 7 years, permanent job, would cover a higher repayment
const EXAMPLE = {
  score: 78.9,
  rate: 10.75,
  principal: 1049238.5,
  gross: 89700,
  repayment: 10652.17,
  buy: [20262, 89533, 163262, 241784, 325465, 414701, 509924, 611606],
  rent: [180000, 194404, 202327, 202719, 194408, 176086, 146297, 103418],
};

const FACTORS = [
  { name: "Money left each month", note: "What's left after the bond, levy, rates, upkeep, living costs and debt.", weight: 40, score: 47.15 },
  { name: "Time horizon", note: "How long you plan to stay. Buying costs take years to recover.", weight: 25, score: 100 },
  { name: "Employment", note: "Permanent, contract or self-employed. Banks look at this when approving a bond.", weight: 25, score: 100 },
  { name: "Coping with a rate rise", note: "How you'd handle your repayment going up if interest rates rose.", weight: 10, score: 100 },
];

const TOOLS = [
  { icon: ClipboardCheck, title: "Buy or rent assessment", body: "Your full verdict in about 10 minutes.", href: START },
  { icon: Calculator, title: "Bond repayment calculator", body: "See the monthly cost of a home loan." },
  { icon: ReceiptText, title: "Transfer & bond costs", body: "The cash you need on day one, including transfer duty." },
  { icon: HousePlus, title: "First-home subsidy check", body: "See if you qualify for First Home Finance." },
];

const SITUATIONS = [
  ["I'm renting", "See whether buying would leave you better or worse off."],
  ["I'm paying off a bond", "Thinking of moving? Compare buying again with renting."],
  ["I own my home", "Weigh your next move: buy again or rent."],
];

const STEPS = [
  ["Step 1", "Tell us about your finances", "Income, savings, debts, and the home you have in mind."],
  ["Step 2", "Add a bank statement", "Optional. We check your actual income and spending against what you told us."],
  ["Step 3", "Get your verdict", "Buy, rent, or too close to call, with the reasoning in plain language."],
];

const DATA_POINTS = [
  { icon: FileText, title: "Statements held briefly", body: "Read for analysis, then deleted once your results are ready." },
  { icon: Clock, title: "Sessions expire in 2 hours", body: "Your answers and results are removed automatically." },
  { icon: UserX, title: "No account needed", body: "No sign-up, no email, no marketing." },
];

const FAQS = [
  ["Is this financial advice?", "No. It's a decision aid that shows how your numbers compare. Speak to a registered adviser or your bank before committing to a home loan."],
  ["Do I need to upload a bank statement?", "No. It's optional, but it lets us check your real income and spending against your answers."],
  ["How is the recommendation calculated?", "Four weighted factors give a score out of 100. Above 55 leans buy, below 45 leans rent. An affordability check can override a buy verdict if renting leaves you clearly better off."],
  ["Can I ask questions about my result?", "Yes. Your results page has an assistant that explains any figure in plain language and shows how it was worked out. It explains the result but can't change it."],
];

const NAV = [
  ["#tools", "Tools"],
  ["#how", "How it works"],
  ["#methodology", "Methodology"],
  ["#data", "Your data"],
  ["#faq", "FAQ"],
];

// Non-breaking spaces keep an amount on one line
function rand(value: number): string {
  return "R " + Math.round(value).toLocaleString("en-ZA").replace(/\D/g, " ");
}

// 20-year repayment on the example bond at a given annual rate
function repayment(rate: number): number {
  const r = rate / 1200;
  return (EXAMPLE.principal * r) / (1 - Math.pow(1 + r, -240));
}

// Gauge ticks: 41 over the half dial; mint from the 55 threshold to the score
const TICKS = (() => {
  const out = { dim: "", mid: "", on: "" };
  for (let i = 0; i <= 40; i++) {
    const v = (i / 40) * 100;
    const a = Math.PI - (i / 40) * Math.PI;
    const r1 = i % 5 === 0 ? 103 : 110;
    const seg = `M${(150 + r1 * Math.cos(a)).toFixed(1)} ${(150 - r1 * Math.sin(a)).toFixed(1)}L${(150 + 120 * Math.cos(a)).toFixed(1)} ${(150 - 120 * Math.sin(a)).toFixed(1)}`;
    if (v > 55 && v <= EXAMPLE.score) out.on += seg;
    else if (v >= 45 && v <= 55) out.mid += seg;
    else out.dim += seg;
  }
  return out;
})();

const X = (i: number) => 48 + i * (572 / 7);
const Y = (v: number) => 260 - (v / 600000) * 220;
const path = (series: number[]) => series.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
const BUY_PATH = path(EXAMPLE.buy);
const RENT_PATH = path(EXAMPLE.rent);

function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#0B2620" />
      <path d="M11 23 L24 12.5 L37 23 M14.5 20.5 V36 H33.5 V20.5" fill="none" stroke="#3FE0AE" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 32v-3 M24 32v-6 M28 32v-9" stroke="#3FE0AE" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

const fill = (value: string, track?: string) => ({ "--fill": value, ...(track ? { "--trk": track } : {}) }) as CSSProperties;

export default function GlasshouseLanding({ prime, checked }: { prime: string | null; checked: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rateDelta, setRateDelta] = useState(0);
  const [year, setYear] = useState(3);

  const rate = EXAMPLE.rate + rateDelta;
  const pay = repayment(rate);
  const diff = pay - EXAMPLE.repayment;
  const share = (pay / EXAMPLE.gross) * 100;
  const buyNow = EXAMPLE.buy[year];
  const rentNow = EXAMPLE.rent[year];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // The one hero entrance
        gsap
          .timeline({ defaults: { ease: "expo.out" } })
          .from(".ln", { yPercent: 105, duration: 1.3, stagger: 0.1 })
          .from(".enter", { y: 16, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, "-=0.9")
          .from(".result", { y: 70, rotateX: -12, autoAlpha: 0, duration: 1.4 }, "-=0.9")
          .from(".pane-mid, .pane-back", { y: 50, autoAlpha: 0, duration: 1.4, stagger: 0.1 }, "<0.1")
          .from(".needle", { rotation: -90, svgOrigin: "150 150", duration: 1.8, ease: "power3.inOut" }, "-=1.1");

        // Moment one: the tally counts while its bars draw
        const count = root.current?.querySelector<HTMLElement>(".count");
        const tally = gsap.timeline({ scrollTrigger: { trigger: ".tally", start: "top 75%", once: true } });
        tally.from(".bar i", { scaleX: 0, duration: 1.2, stagger: 0.12, ease: "power2.out" });
        if (count) {
          const counter = { v: 0 };
          tally.to(counter, { v: EXAMPLE.score, duration: 1.6, ease: "power2.out", onUpdate: () => { count.textContent = counter.v.toFixed(1); } }, 0);
        }

        // Moment two: the horizon lines draw once
        gsap.from(".draw", { strokeDashoffset: 1, duration: 1.8, ease: "power2.inOut", stagger: 0.15, scrollTrigger: { trigger: ".chart", start: "top 75%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div className="gh" ref={root}>
      <header className="hero on-dark" aria-labelledby="gh-h1">
        <Image
          src="/images/glasshouse/d1-hero.jpg"
          alt="A concrete and glass house on a Highveld ridge at blue hour, lit warm from inside, with a reflecting pool"
          fill
          priority
          sizes="100vw"
          className="hero-img"
        />
        {prime && checked && (
          <p className="rates num">
            <span>
              Prime lending rate <b>{prime}</b>, checked {checked}
            </span>
            <Link href="/methodology">Rates and assumptions</Link>
          </p>
        )}
        <nav className="w nav" aria-label="Primary">
          <Link className="brand" href="/">
            <Logo />
            Buy or Rent Advisor
          </Link>
          <ul className="links">
            {NAV.map(([href, label]) => (
              <li key={href}>
                <a href={href}>{label}</a>
              </li>
            ))}
          </ul>
          <div className="nav-end">
            <Link className="btn btn-quiet start-top" href={START}>
              Start assessment
            </Link>
            <button className="btn btn-quiet menu-btn" type="button" aria-expanded={menuOpen} aria-controls="gh-sheet" onClick={() => setMenuOpen(true)}>
              <Menu className="ic" aria-hidden="true" />
              Menu
            </button>
          </div>
        </nav>
        {menuOpen && (
          <div className="sheet" id="gh-sheet" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="sheet-top">
              <span className="brand">Buy or Rent Advisor</span>
              <button className="btn btn-quiet" type="button" onClick={() => setMenuOpen(false)}>
                Close
              </button>
            </div>
            <ul>
              {NAV.map(([href, label]) => (
                <li key={href}>
                  <a href={href} onClick={() => setMenuOpen(false)}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <Link className="btn btn-light" href={START}>
              Start your assessment
              <ArrowRight className="ic" aria-hidden="true" />
            </Link>
          </div>
        )}

        <div className="w hero-body">
          <div className="hero-copy">
            <h1 className="h1" id="gh-h1">
              <span className="mask"><span className="ln">Buy or rent?</span></span>
              <span className="mask"><span className="ln">Get a clear answer.</span></span>
            </h1>
            <p className="lede enter">A verdict built from your real numbers, with the reasoning shown.</p>
            <div className="actions enter">
              <Link className="btn btn-light" href={START}>
                Start your assessment
                <ArrowRight className="ic" aria-hidden="true" />
              </Link>
              <a className="link" href="#how">How it works</a>
            </div>
            <ul className="assure enter">
              <li><Clock className="ic" aria-hidden="true" />About 10 minutes</li>
              <li><User className="ic" aria-hidden="true" />No sign-up</li>
              <li><Info className="ic" aria-hidden="true" />Not financial advice</li>
            </ul>
          </div>

          <div className="stack">
            <div className="pane-back gloss g-dark" aria-hidden="true" />
            <div className="pane-mid gloss g-dark" aria-hidden="true" />
            <figure className="result gloss g-dark" aria-label="Example result: Buy, high strength, 78.9 out of 100">
              <div className="row">
                <figcaption className="label">Example result</figcaption>
                <span className="label">Score out of 100</span>
              </div>
              <svg className="gauge" viewBox="0 0 300 156" aria-hidden="true">
                <path d={TICKS.dim} stroke="rgba(255,255,255,.32)" strokeWidth="1.3" strokeLinecap="round" fill="none" />
                <path d={TICKS.mid} stroke="rgba(255,255,255,.78)" strokeWidth="1.6" strokeLinecap="round" fill="none" />
                <path d={TICKS.on} stroke="#3FE0AE" strokeWidth="2" strokeLinecap="round" fill="none" />
                <g className="needle" transform={`rotate(${((EXAMPLE.score - 50) * 1.8).toFixed(2)} 150 150)`}>
                  <line x1="150" y1="150" x2="150" y2="44" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
                </g>
                <circle cx="150" cy="150" r="7" fill="#061A15" stroke="#3FE0AE" strokeWidth="3" />
                <text x="22" y="154" fill="#A9C2B8" fontSize="12">Rent</text>
                <text x="278" y="154" fill="#A9C2B8" fontSize="12" textAnchor="end">Buy</text>
              </svg>
              <div className="row" style={{ alignItems: "flex-end" }}>
                <div>
                  <p className="verdict">Buy</p>
                  <span className="strength">High strength</span>
                </div>
                <p className="score num"><b>78.9</b> / 100</p>
              </div>
              <div className="pair num">
                <div><span className="label">Left monthly, buying</span><strong>{rand(30650)}</strong></div>
                <div><span className="label">Left monthly, renting</span><strong>{rand(30500)}</strong></div>
              </div>
              <p className="bondline num">{rand(EXAMPLE.principal)} bond at 10.75% over 20 years at {rand(EXAMPLE.repayment)}/month</p>
            </figure>
          </div>
        </div>
      </header>

      <main>
        <section className="sec tools-sec" id="tools" aria-labelledby="gh-tools">
          <div className="atmo" aria-hidden="true">
            <Image src="/images/glasshouse/d1-hero.jpg" alt="" fill sizes="50vw" className="atmo-img" />
          </div>
          <div className="w">
            <h2 className="h2" id="gh-tools">Tools to plan your move</h2>
            <div className="tools">
              {TOOLS.map(({ icon: Icon, title, body, href }) => {
                const inner = (
                  <>
                    <span className="badge"><Icon className="ic" strokeWidth={1.6} aria-hidden="true" /></span>
                    <h3>{title}</h3>
                    <p>{body}</p>
                    {href ? (
                      <span className="tag">Start<ArrowRight className="ic" style={{ width: 16, height: 16 }} aria-hidden="true" /></span>
                    ) : (
                      <span className="tag soon">Coming soon</span>
                    )}
                  </>
                );
                return href ? (
                  <Link key={title} className="tool gloss g-light" href={href}>{inner}</Link>
                ) : (
                  <div key={title} className="tool gloss g-light">{inner}</div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="sec" aria-labelledby="gh-start">
          <div className="w">
            <h2 className="h2" id="gh-start">Where are you starting from?</h2>
            <ul className="index">
              {SITUATIONS.map(([title, body]) => (
                <li key={title}>
                  <Link href={START}>
                    <span className="t">{title}</span>
                    <span className="d">{body}</span>
                    <span className="go"><ArrowRight className="ic" aria-hidden="true" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="sec canvas" id="how" aria-labelledby="gh-how">
          <div className="w">
            <h2 className="h2" id="gh-how">Three steps to a clear answer</h2>
            <ol className="steps">
              {STEPS.map(([n, title, body]) => (
                <li key={title}>
                  <span className="n">{n}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="sec" id="methodology" aria-labelledby="gh-method">
          <div className="w rules">
            <div>
              <h2 className="h2" id="gh-method">Rules decide. AI explains.</h2>
              <p className="lead">
                Your verdict comes from fixed, published rules, so the same numbers always give the same answer. AI only writes
                the explanation you read afterwards, and answers your questions about it.
              </p>
              <p style={{ margin: "28px 0 0" }}>
                <Link className="btn btn-line" href="/methodology">
                  Read our methodology
                  <ArrowUpRight className="ic" aria-hidden="true" />
                </Link>
              </p>
            </div>
            <figure className="tally gloss g-light" aria-label="How the example scored 78.9 out of 100">
              <div className="tally-top">
                <p className="total num" aria-hidden="true"><span className="count">78.9</span></p>
                <p className="total-note"><b>Buy, high strength</b>Example score out of 100</p>
              </div>
              <ul className="rows">
                {FACTORS.map((f) => (
                  <li key={f.name}>
                    <span className="nm">{f.name}</span>
                    <span className="wt num">{f.weight}% weight</span>
                    <span className="pt num">
                      {((f.score * f.weight) / 100).toFixed(1)}
                      <span className="of"> / {f.weight}</span>
                    </span>
                    <span className="note">{f.note}</span>
                    <span className="bar"><i style={{ width: `${f.score}%` }} /></span>
                  </li>
                ))}
              </ul>
              <div className="zones" aria-hidden="true">
                <div className="track">
                  <span style={{ background: "#C9DAD3" }} />
                  <span style={{ background: "#E6F2EE" }} />
                  <span style={{ background: "#1D5C4B" }} />
                </div>
                <span className="pin" style={{ left: `${EXAMPLE.score}%` }} />
                <div className="zone-key"><span>Below 45 leans rent</span><span>Too close to call</span><span>Above 55 leans buy</span></div>
              </div>
            </figure>
          </div>
        </section>

        <section className="stress on-dark" id="rates" aria-labelledby="gh-rates">
          <Image src="/images/glasshouse/d1-interior.jpg" alt="" fill sizes="100vw" className="stress-img" />
          <div className="w" style={{ width: "100%" }}>
            <div className="console gloss g-dark">
              <p className="label" style={{ margin: 0 }}>Worked example</p>
              <h2 className="h2" id="gh-rates" style={{ marginTop: 10 }}>What if rates rise?</h2>
              <p className="pay num">{rand(pay)}</p>
              <p className="delta num">a month, <b>{(diff >= 0 ? "+" : "−") + rand(Math.abs(diff))}</b> against today</p>
              <div className="slider">
                <label htmlFor="gh-rate"><span>Bond interest rate</span><b className="num">{rate.toFixed(2)}%</b></label>
                <input
                  id="gh-rate"
                  type="range"
                  min={-2}
                  max={4}
                  step={0.25}
                  value={rateDelta}
                  onChange={(e) => setRateDelta(parseFloat(e.target.value))}
                  style={fill(`${((rateDelta + 2) / 6) * 100}%`)}
                />
                <div className="ticks num" aria-hidden="true"><span>8.75%</span><span>10.75% today</span><span>14.75%</span></div>
              </div>
              <div className="share">
                <div className="row"><span>Repayment as a share of gross income</span><b className="num">{share.toFixed(1)}%</b></div>
                <div className="meter"><i style={{ width: `${((share / 50) * 100).toFixed(1)}%` }} /><u style={{ left: "60%" }} /></div>
              </div>
              <p className="fine num">
                {rand(EXAMPLE.principal)} over 20 years. The white mark is the 30% limit banks use. Every verdict is tested at
                +2%, which here is {rand(repayment(EXAMPLE.rate + 2))} a month.
              </p>
            </div>
          </div>
        </section>

        <section className="sec canvas" aria-labelledby="gh-hz">
          <div className="w horizon">
            <div>
              <h2 className="h2" id="gh-hz">Buying pulls ahead in year 3.</h2>
              <p className="lead">
                If you buy: what you&apos;d walk away with after selling. If you rent: your savings invested, plus or minus the
                monthly difference.
              </p>
              <p className="label" style={{ marginTop: 24, maxWidth: "36ch" }}>
                Assumes house prices grow 5% a year, rent and owner costs 6%, investments return 9%, and selling costs 7%.
              </p>
            </div>
            <figure className="chartbox gloss g-light">
              <svg className="chart" viewBox="0 0 640 300" role="img" aria-label="Wealth if you buy or rent over a 7-year stay; buying overtakes renting in year 3">
                <line x1="48" y1="260" x2="620" y2="260" stroke="#0F1A17" />
                <line x1="48" y1="150" x2="620" y2="150" stroke="#E2E7E4" />
                <line x1="48" y1="40" x2="620" y2="40" stroke="#E2E7E4" />
                <text className="odd" x="40" y="264" textAnchor="end">0</text>
                <text x="40" y="154" textAnchor="end">R300k</text>
                <text x="40" y="44" textAnchor="end">R600k</text>
                {EXAMPLE.buy.map((_, i) => (
                  <text key={i} className={i % 2 ? "odd" : undefined} x={X(i)} y="284" textAnchor={i === 7 ? "end" : "middle"}>
                    {i === 0 ? "Now" : i === 7 ? "7 years" : i}
                  </text>
                ))}
                <path className="draw" d={RENT_PATH} fill="none" stroke="#B0742E" strokeWidth="2.5" pathLength={1} />
                <path className="draw" d={BUY_PATH} fill="none" stroke="#1D5C4B" strokeWidth="3" pathLength={1} />
                <line x1={X(year)} y1="30" x2={X(year)} y2="260" stroke="#0F1A17" strokeOpacity=".35" strokeDasharray="2 4" />
                <circle cx={X(year)} cy={Y(buyNow)} r="6" fill="#1D5C4B" />
                <circle cx={X(year)} cy={Y(rentNow)} r="6" fill="#B0742E" />
              </svg>
              <label className="label" htmlFor="gh-year" style={{ display: "block", marginTop: 16 }}>Year {year} of a 7-year stay</label>
              <input
                id="gh-year"
                type="range"
                min={0}
                max={7}
                step={1}
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value, 10))}
                style={fill(`${(year / 7) * 100}%`, "#1D5C4B")}
              />
              <div className="read num">
                <div><span className="label"><i className="key" style={{ background: "#1D5C4B" }} />If you buy</span><strong>{rand(buyNow)}</strong></div>
                <div><span className="label"><i className="key" style={{ background: "#B0742E" }} />If you rent</span><strong>{rand(rentNow)}</strong></div>
                <div><span className="label">{buyNow >= rentNow ? "Buying ahead by" : "Renting ahead by"}</span><strong>{rand(Math.abs(buyNow - rentNow))}</strong></div>
              </div>
            </figure>
          </div>
        </section>

        <section className="sec forest on-dark" id="data" aria-labelledby="gh-data">
          <div className="atmo" aria-hidden="true">
            <Image src="/images/glasshouse/d1-hero.jpg" alt="" fill sizes="50vw" className="atmo-img" />
          </div>
          <div className="w">
            <h2 className="h2" id="gh-data">Built to forget you.</h2>
            <p className="lead">We only keep what we need to produce your result, and only for as long as it takes.</p>
            <div className="ledger gloss g-dark">
              <ul>
                {DATA_POINTS.map(({ icon: Icon, title, body }) => (
                  <li key={title}>
                    <span className="badge"><Icon className="ic" strokeWidth={1.6} aria-hidden="true" /></span>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="sec" id="faq" aria-labelledby="gh-faq">
          <div className="w faq">
            <h2 className="h2" id="gh-faq">Questions</h2>
            <div>
              {FAQS.map(([q, a], i) => (
                <details key={q} open={i === 0}>
                  <summary>
                    {q}
                    <Plus className="ic" aria-hidden="true" />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="close on-dark" aria-labelledby="gh-close">
          <Image src="/images/glasshouse/d1-close.jpg" alt="" fill sizes="100vw" className="close-img" />
          <div className="w close-in">
            <h2 className="h2" id="gh-close">Know where you stand in 10 minutes.</h2>
            <Link className="btn btn-light" href={START}>
              Start your assessment
              <ArrowRight className="ic" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="w foot-in">
          <div>
            <Link className="brand" href="/">
              <Logo size={28} />
              Buy or Rent Advisor
            </Link>
            <p className="about">A transparent, explainable buy-versus-rent recommendation based on your real numbers.</p>
          </div>
          <ul>
            <li><a href="#tools">Tools</a></li>
            <li><a href="#how">How it works</a></li>
            <li><Link href="/methodology">Methodology</Link></li>
            <li><Link href="/privacy">Privacy notice</Link></li>
            <li><Link href="/terms">Terms of use</Link></li>
          </ul>
        </div>
        <div className="w">
          <div className="legal">
            <p>Buy or Rent Advisor is a decision aid, not financial advice, and is not a registered financial services provider. © 2026</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
