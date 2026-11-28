// Landing page, following the "A · Forest" design direction

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileText,
  HousePlus,
  Info,
  Menu,
  ReceiptText,
  User,
  UserX,
} from "lucide-react";
import AppHeader from "@/components/layout/AppHeader";
import { focusRing, primaryBtn } from "@/components/layout/PageShell";
import SiteFooter from "@/components/layout/SiteFooter";
import { BondArt, OwnArt, RentingArt } from "@/components/landing/SituationArt";
import SituationGrid from "@/components/landing/SituationGrid";
import { FACTOR_LABELS, getRates } from "@/lib/api-client";
import { longDate, rateFormat } from "@/lib/format";

const START = "/assessment/1";

const NAV = [
  ["#tools", "Tools"],
  ["#how", "How it works"],
  ["#assess", "Methodology"],
  ["#data", "Your data"],
  ["#faq", "FAQ"],
];

// Worked example, fixed at prime 10.75% (recompute with compute_score if you change it):
// income 60 000, price 1 150 000, savings 180 000, living 25 000, rent 12 500, 7 years, stable job, risk 4
const EXAMPLE = {
  verdict: "Buy",
  strength: "Moderate-high strength",
  score: "73.6",
  buyLeft: "R 24 194",
  rentLeft: "R 22 500",
  bond: "R 970 000 bond at 10.75% over 20 years at R 9 848/month",
};

const TOOLS = [
  { icon: ClipboardCheck, title: "Buy or rent assessment", body: "Your full verdict in about 10 minutes.", href: START, cta: "Start" },
  { icon: Calculator, title: "Bond repayment calculator", body: "See the monthly cost of a home loan." },
  { icon: ReceiptText, title: "Transfer & bond costs", body: "The cash you need on day one, including transfer duty." },
  { icon: HousePlus, title: "First-home subsidy check", body: "See if you qualify for First Home Finance." },
];

const SITUATIONS = [
  { art: RentingArt, title: "I'm renting", body: "See whether buying would leave you better or worse off." },
  { art: BondArt, title: "I'm paying off a bond", body: "Thinking of moving? Compare buying again with renting." },
  { art: OwnArt, title: "I own my home", body: "Weigh your next move: buy again or rent." },
];

const STEPS = [
  ["Tell us about your finances", "Income, savings, debts, and the home you have in mind."],
  ["Add a bank statement", "Optional. We check your actual income and spending against what you told us."],
  ["Get your verdict", "Buy, rent, or too close to call, with the reasoning in plain language."],
];

const FACTOR_NOTES: Record<string, string> = {
  disposable_income: "What's left each month after the bond, levy, rates, upkeep, living costs and debt.",
  time_horizon: "How long you plan to stay. Buying costs take years to recover.",
  employment: "Permanent, contract or self-employed. Banks look at this when approving a bond.",
  rate_rise_comfort: "How you'd handle your repayment going up if interest rates rose.",
};

const DATA_POINTS = [
  { icon: FileText, title: "Statements held briefly", body: "Read for analysis, then deleted once your results are ready." },
  { icon: Clock, title: "Sessions expire in 2 hours", body: "Your answers and results are removed automatically." },
  { icon: UserX, title: "No account needed", body: "No sign-up, no email, no marketing." },
];

const FAQS = [
  ["Is this financial advice?", "No. It's a decision aid that shows how your numbers compare. Speak to a registered adviser or your bank before committing to a home loan."],
  ["Do I need to upload a bank statement?", "No. It's optional, but it lets us check your real income and spending against your answers."],
  ["How is the recommendation calculated?", "Four weighted factors give a score out of 100. Above 55 leans buy, below 45 leans rent. An affordability check can override a buy verdict if renting leaves you clearly better off."],
];

const wrap = "mx-auto w-full max-w-[1200px] px-4 md:px-8";
const sec = "py-[72px] md:py-28";

export default async function LandingPage() {
  // Prime rate comes from the backend (config.py), the single source
  const rates = await getRates();

  return (
    <div className="min-w-0 bg-forest-canvas text-forest-ink">
      {/* Rates strip: hidden when the API can't be reached rather than showing a stale figure */}
      {rates && (
        <div className="bg-forest-950 text-[13px] text-forest-sage">
          <div className={`${wrap} flex min-h-[38px] items-center justify-between gap-4 tabular-nums`}>
            <span>
              Prime lending rate <strong className="font-bold text-white">{rateFormat(rates.prime_rate)}</strong>,
              checked {longDate(rates.prime_checked)}
            </span>
            <Link href="/methodology" className="hidden text-forest-400 no-underline hover:underline md:inline">
              Rates &amp; assumptions →
            </Link>
          </div>
        </div>
      )}

      <AppHeader
        action={
          <div className="flex items-center gap-8">
            <nav aria-label="Primary" className="flex items-center">
              <button
                type="button"
                popoverTarget="site-menu"
                aria-controls="site-menu"
                className={`menubtn min-h-11 items-center gap-2 rounded-[10px] border border-[#9AA8A1] bg-white px-4 text-[15px] font-bold text-forest-ink ${focusRing}`}
              >
                <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
                Menu
              </button>
              <ul id="site-menu" popover="auto" className="sitemenu text-[15px] font-medium">
                {NAV.map(([href, label]) => (
                  <li key={href}>
                    <a
                      href={href}
                      className={`rounded-md text-forest-muted no-underline underline-offset-4 hover:text-forest-900 hover:underline ${focusRing}`}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <Link href={START} className={`${primaryBtn} hidden min-h-11 px-5 text-[15px] md:inline-flex`}>
              Start assessment
            </Link>
          </div>
        }
      />

      <main>
        {/* Hero */}
        <section className="border-b border-forest-line bg-white">
          <div className={`${wrap} flex flex-wrap items-center gap-[72px] pb-28 pt-20`}>
            <div className="min-w-0 flex-[1_1_480px]">
              <h1 className="landing-h1">
                Buy or rent? <span className="inline-block">Get a clear answer.</span>
              </h1>
              <p className="mt-6 max-w-[460px] text-[19px] leading-[30px] text-forest-muted">
                A verdict built from your real numbers, with the reasoning shown.
              </p>
              <Link href={START} className={`${primaryBtn} mt-10 min-h-14 px-[30px] text-base`}>
                Start your assessment
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-forest-muted">
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-forest-700" aria-hidden="true" />
                  About 10 minutes
                </li>
                <li className="flex items-center gap-2">
                  <User className="h-4 w-4 text-forest-700" aria-hidden="true" />
                  No sign-up
                </li>
                <li className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-forest-700" aria-hidden="true" />
                  Not financial advice
                </li>
              </ul>
            </div>

            <div className="min-w-0 flex-[1_1_460px]">
              <Image
                src="/hero.jpg"
                alt="A woman working through paperwork at a sunny kitchen table, a jacaranda in bloom outside"
                width={1400}
                height={788}
                priority
                sizes="(max-width: 1200px) 100vw, 560px"
                className="block h-[500px] w-full rounded-[20px] object-cover object-[70%_center]"
              />
              {/* Example result card: numbers from compute_score (inputs in EXAMPLE comment) */}
              <div className="relative mx-3 -mt-14 max-w-[380px] rounded-2xl border border-forest-line bg-white p-7 text-forest-ink shadow-[0_1px_2px_rgba(11,38,32,0.06),0_20px_48px_rgba(11,38,32,0.16)] md:mx-0 md:-ml-16 md:-mt-[170px]">
                <p className="text-sm text-forest-muted">Example result</p>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[44px] font-extrabold leading-[48px] tracking-[-0.03em]">{EXAMPLE.verdict}</p>
                    <p className="mt-1.5 text-sm font-bold text-forest-700">{EXAMPLE.strength}</p>
                  </div>
                  <p className="text-sm tabular-nums text-forest-muted">
                    <span className="text-[30px] font-bold tracking-[-0.02em] text-forest-ink">{EXAMPLE.score}</span> / 100
                  </p>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {[
                    ["Left monthly, buying", EXAMPLE.buyLeft],
                    ["Left monthly, renting", EXAMPLE.rentLeft],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-forest-canvas p-3.5">
                      <p className="text-[13px] text-forest-muted">{label}</p>
                      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3.5 text-[13px] tabular-nums text-forest-muted">{EXAMPLE.bond}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Tools */}
        <section id="tools" className={sec}>
          <div className={wrap}>
            <h2 className="landing-h2">Tools to plan your move</h2>
            <div className="mt-12 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,15.5rem),1fr))]">
              {TOOLS.map(({ icon: Icon, title, body, href, cta }) => {
                const inner = (
                  <article className="flex h-full flex-col gap-3.5 p-7">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-tint">
                      <Icon className="h-[26px] w-[26px] text-forest-700" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <h3 className="text-lg font-bold leading-6">{title}</h3>
                    <p className="text-[15px] leading-[23px] text-forest-muted">{body}</p>
                    <span className={`mt-auto text-[15px] font-bold ${href ? "text-forest-700" : "text-forest-muted"}`}>
                      {href ? `${cta} →` : "Coming soon"}
                    </span>
                  </article>
                );
                return href ? (
                  <Link
                    key={title}
                    href={href}
                    className={`block rounded-2xl border border-forest-line bg-white text-forest-ink transition hover:border-forest-700 hover:shadow-[0_8px_24px_rgba(11,38,32,0.08)] ${focusRing}`}
                  >
                    {inner}
                  </Link>
                ) : (
                  <div key={title} className="rounded-2xl border border-dashed border-forest-line bg-white/60">
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Situations */}
        <section className={`${sec} border-t border-forest-line bg-white`}>
          <div className={wrap}>
            <h2 className="landing-h2">Where are you starting from?</h2>
            <SituationGrid>
              {SITUATIONS.map(({ art: Art, title, body }) => (
                <Link
                  key={title}
                  href={START}
                  className={`sit block overflow-hidden rounded-[20px] border border-transparent bg-forest-900 text-white ${focusRing}`}
                >
                  <article className="flex h-full flex-col">
                    <Art />
                    <div className="flex flex-1 items-end justify-between gap-4 p-6">
                      <div>
                        <h3 className="text-[22px] font-bold leading-7">{title}</h3>
                        <p className="mt-2 text-[15px] leading-[23px] text-forest-mist">{body}</p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="arrow flex h-11 w-11 flex-none items-center justify-center rounded-full bg-forest-400"
                      >
                        <ArrowRight className="h-4 w-4 text-[#062019]" strokeWidth={2.2} />
                      </span>
                    </div>
                  </article>
                </Link>
              ))}
            </SituationGrid>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className={`${sec} border-t border-forest-line`}>
          <div className={wrap}>
            <h2 className="landing-h2 max-w-[640px]">Three steps to a clear answer</h2>
            <ol className="mt-14 grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
              {STEPS.map(([title, body], i) => (
                <li key={title} className="rounded-2xl border border-forest-line bg-white p-8">
                  <p className="text-sm font-bold tabular-nums text-forest-700">0{i + 1}</p>
                  <h3 className="mt-4 text-xl font-bold">{title}</h3>
                  <p className="mt-2.5 text-base leading-[26px] text-forest-muted">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Methodology */}
        <section id="assess" className={`${sec} border-y border-forest-line bg-white`}>
          <div className={`${wrap} flex flex-wrap gap-16`}>
            <div className="min-w-0 flex-[1_1_380px]">
              <h2 className="landing-h2">Rules decide. AI explains.</h2>
              <p className="mt-5 text-[17px] leading-7 text-forest-muted">
                Your verdict comes from fixed, published rules, so the same numbers always give the same
                answer. AI only writes the explanation you read afterwards.
              </p>
              <Link
                href="/methodology"
                className={`mt-6 inline-block rounded-md text-base font-bold text-forest-700 hover:text-forest-900 ${focusRing}`}
              >
                Read our methodology →
              </Link>
            </div>
            <div className="flex min-w-0 flex-[1_1_480px] flex-col">
              {FACTOR_LABELS.map(([key, label, weight]) => (
                <div key={key} className="flex justify-between gap-6 border-b border-forest-line py-[22px] last:border-b-0">
                  <div>
                    <p className="text-lg font-bold">{label}</p>
                    <p className="mt-1 text-[15px] text-forest-muted">{FACTOR_NOTES[key]}</p>
                  </div>
                  <p className="text-[22px] font-bold tabular-nums text-forest-700">{weight}%</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Your data */}
        <section id="data" className={sec}>
          <div className={wrap}>
            <div className="flex flex-wrap gap-12 rounded-3xl bg-forest-900 p-8 text-white md:p-14">
              <div className="min-w-0 flex-[1_1_320px]">
                <h2 className="landing-h2">Built to forget you.</h2>
                <p className="mt-5 text-[17px] leading-7 text-forest-mist">
                  We only keep what we need to produce your result, and only for as long as it takes.
                </p>
              </div>
              <div className="grid min-w-0 flex-[1_1_480px] gap-8 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
                {DATA_POINTS.map(({ icon: Icon, title, body }) => (
                  <div key={title}>
                    <Icon className="h-7 w-7 text-forest-400" strokeWidth={1.6} aria-hidden="true" />
                    <h3 className="mt-3.5 text-[17px] font-bold">{title}</h3>
                    <p className="mt-1.5 text-[15px] leading-6 text-forest-mist">{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className={`${sec} !pt-0`} aria-labelledby="faq-heading">
          <div className={`${wrap} max-w-[860px]`}>
            <h2 id="faq-heading" className="landing-h2 text-center">
              Questions
            </h2>
            <div className="mt-10 border-t border-forest-line">
              {FAQS.map(([q, a], i) => (
                <details key={q} open={i === 0} className="faq border-b border-forest-line py-[22px]">
                  <summary className={`flex items-center gap-3 rounded-md text-lg font-bold hover:text-forest-700 ${focusRing}`}>
                    <ChevronDown className="chev h-5 w-5 flex-none text-forest-700" strokeWidth={2.2} aria-hidden="true" />
                    {q}
                  </summary>
                  <p className="ml-8 mt-3 text-base leading-[26px] text-forest-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="pb-28">
          <div className={wrap}>
            <div className="rounded-3xl border border-forest-line bg-white px-8 py-14 text-center">
              <h2 className="landing-h2">Know where you stand in 10 minutes.</h2>
              <Link href={START} className={`${primaryBtn} mt-7 min-h-[52px] px-7 text-base`}>
                Start your assessment
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
