// Landing page: Astryx components on the forest theme

import Link from "next/link";
import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import {
  ArrowRight,
  Calculator,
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
import { focusRing } from "@/components/layout/PageShell";
import SiteFooter from "@/components/layout/SiteFooter";
import LinkButton from "@/components/ui/LinkButton";
import HeroScale from "@/components/landing/HeroScale";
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

// Worked example, fixed at prime 10.75% (recompute with compute_score if you change it): take-home 65 000,
// gross 89 700, first-time buyer, price 1 150 000, savings 180 000, living 22 000, rent 12 500, 7 years,
// permanent job, would cover a higher repayment
const EXAMPLE = {
  verdict: "buy" as const,
  title: "Buy",
  strength: "High strength",
  score: 78.9,
  buyLeft: "R 30 650",
  rentLeft: "R 30 500",
  bond: "R 1 049 239 bond at 10.75% over 20 years at R 10 652/month",
};

const REASSURANCES = [
  { icon: Clock, text: "About 10 minutes" },
  { icon: User, text: "No sign-up" },
  { icon: Info, text: "Not financial advice" },
];

const TOOLS = [
  { icon: ClipboardCheck, title: "Buy or rent assessment", body: "Your full verdict in about 10 minutes.", href: START },
  { icon: Calculator, title: "Bond repayment calculator", body: "See the monthly cost of a home loan." },
  { icon: ReceiptText, title: "Transfer & bond costs", body: "The cash you need on day one, including transfer duty." },
  { icon: HousePlus, title: "First-home subsidy check", body: "See if you qualify for First Home Finance." },
];

// --d staggers the illustrations: shrinking gaps read as one wave
const SITUATIONS = [
  { art: RentingArt, title: "I'm renting", body: "See whether buying would leave you better or worse off.", delay: "0s" },
  { art: BondArt, title: "I'm paying off a bond", body: "Thinking of moving? Compare buying again with renting.", delay: "0.12s" },
  { art: OwnArt, title: "I own my home", body: "Weigh your next move: buy again or rent.", delay: "0.2s" },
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
  ["Can I ask questions about my result?", "Yes. Your results page has an assistant that explains any figure in plain language and shows how it was worked out. It explains the result but can't change it."],
];

const wrap = "mx-auto w-full max-w-[1200px] px-4 md:px-8";
const sec = "py-[72px] md:py-24";
const cardBox = "rounded-xl bg-white shadow-[0_2px_4px_rgba(11,38,32,0.05),0_4px_8px_rgba(11,38,32,0.08)]";

export default async function LandingPage() {
  // Prime rate comes from the backend (config.py), the single source
  const rates = await getRates();

  return (
    <div className="min-w-0 bg-forest-canvas text-forest-ink">
      {/* Rates strip: hidden when the API can't be reached rather than showing a stale figure */}
      {rates && (
        <div className="bg-forest-950 text-[13px] text-forest-sage">
          <div className={`${wrap} flex min-h-[38px] items-center justify-center gap-4 tabular-nums`}>
            <span>
              Prime lending rate <strong className="font-bold text-white">{rateFormat(rates.prime_rate)}</strong>,
              checked {longDate(rates.prime_checked)}
            </span>
            <Link href="/methodology" className="hidden text-forest-400 no-underline hover:underline md:inline">
              Rates and assumptions
            </Link>
          </div>
        </div>
      )}

      <AppHeader
        action={
          <div className="flex items-center gap-6">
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
            <span className="hidden md:inline-flex">
              <LinkButton label="Start assessment" variant="primary" href={START} />
            </span>
          </div>
        }
      />

      <main>
        {/* Hero: centred message, then the balance scale tipping to a worked example */}
        <section className="border-b border-forest-line bg-white">
          <div className={`${wrap} flex flex-col gap-10 pb-20 pt-16 md:pb-24 md:pt-20`}>
            <div className="flex flex-col items-center gap-6 text-center">
              <h1 className="landing-h1">Buy or rent? Get a clear answer.</h1>
              <p className="max-w-[520px] text-[19px] leading-[30px] text-forest-muted [text-wrap:balance]">
                A verdict built from your real numbers, with the reasoning shown.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <LinkButton
                  label="Start your assessment"
                  variant="primary"
                  size="lg"
                  href={START}
                 
                  endContent={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                />
                <LinkButton label="How it works" variant="secondary" size="lg" href="#how" />
              </div>
              <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2.5 text-sm text-forest-muted">
                {REASSURANCES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-forest-700" aria-hidden="true" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            <figure
              data-bal=""
              className="m-0 flex flex-wrap items-center gap-8 rounded-[28px] border border-forest-line bg-white p-6 shadow-[0_1px_2px_rgba(11,38,32,0.06),0_24px_56px_rgba(11,38,32,0.12)] md:p-8"
            >
              <HeroScale score={EXAMPLE.score} verdict={EXAMPLE.verdict} showReplay={false} className="min-w-0 flex-[1_1_480px]" />
              <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
                <figcaption className="text-sm text-forest-muted">Example result</figcaption>
                <div className="bal-read flex items-end justify-between gap-4">
                  <div>
                    <p className="text-5xl font-extrabold leading-[52px] tracking-[-0.03em]">{EXAMPLE.title}</p>
                    <p className="mt-1.5 text-sm font-bold text-forest-700">{EXAMPLE.strength}</p>
                  </div>
                  <p className="text-sm tabular-nums text-forest-muted">
                    <span className="text-[30px] font-bold tracking-[-0.02em] text-forest-ink">{EXAMPLE.score}</span> / 100
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Left monthly, buying", EXAMPLE.buyLeft],
                    ["Left monthly, renting", EXAMPLE.rentLeft],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-[10px] bg-forest-canvas p-3.5">
                      <p className="text-[13px] text-forest-muted">{label}</p>
                      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
                <p className="text-[13px] tabular-nums text-forest-muted">{EXAMPLE.bond}</p>
              </div>
            </figure>
          </div>
        </section>

        {/* Tools */}
        <section id="tools" className={sec}>
          <div className={wrap}>
            <h2 className="landing-h2">Tools to plan your move</h2>
            <div className="mt-10 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,15.5rem),1fr))]">
              {TOOLS.map(({ icon: Icon, title, body, href }) => {
                const inner = (
                  <article className="flex h-full flex-col gap-3 p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-forest-tint">
                      <Icon className="h-6 w-6 text-forest-700" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <h3 className="text-[17px] font-bold leading-6">{title}</h3>
                    <p className="text-[15px] leading-[22px] text-forest-muted">{body}</p>
                    <span className={`mt-auto text-sm font-bold ${href ? "text-forest-700" : "text-[#8A968F]"}`}>
                      {href ? "Start →" : "Coming soon"}
                    </span>
                  </article>
                );
                return href ? (
                  <Link
                    key={title}
                    href={href}
                    className={`block ${cardBox} text-forest-ink no-underline transition-shadow hover:shadow-[0_2px_4px_rgba(11,38,32,0.05),0_6px_16px_rgba(11,38,32,0.1)] ${focusRing}`}
                  >
                    {inner}
                  </Link>
                ) : (
                  <div key={title} className={cardBox}>
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Situations */}
        <section className={`${sec} !pt-0`}>
          <div className={wrap}>
            <h2 className="landing-h2">Where are you starting from?</h2>
            <SituationGrid>
              {SITUATIONS.map(({ art: Art, title, body, delay }) => (
                <Link
                  key={title}
                  href={START}
                  style={{ ["--d" as string]: delay }}
                  className={`sit group block overflow-hidden rounded-xl border border-forest-line bg-white text-forest-ink no-underline hover:border-forest-700 ${focusRing}`}
                >
                  <article className="flex h-full flex-col">
                    <Art />
                    <div className="flex flex-1 items-end justify-between gap-4 p-6">
                      <div>
                        <h3 className="text-xl font-bold leading-7">{title}</h3>
                        <p className="mt-1.5 text-[15px] leading-[23px] text-forest-muted">{body}</p>
                      </div>
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-forest-tint text-forest-700 transition-colors group-hover:bg-forest-900 group-hover:text-white"
                      >
                        <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                      </span>
                    </div>
                  </article>
                </Link>
              ))}
            </SituationGrid>
          </div>
        </section>

        {/* How it works: a real sequence, so the steps are numbered */}
        <section id="how" className={`${sec} !pt-0`}>
          <div className={wrap}>
            <h2 className="landing-h2">Three steps to a clear answer</h2>
            <ol className="mt-10 grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr))]">
              {STEPS.map(([title, body], i) => (
                <li key={title} className={`${cardBox} p-6`}>
                  <p className="text-sm font-bold text-forest-700">Step {i + 1}</p>
                  <h3 className="mt-3 text-[19px] font-bold">{title}</h3>
                  <p className="mt-2 text-[15px] leading-[23px] text-forest-muted">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Methodology: the four factors as rows in one card */}
        <section id="assess" className={`${sec} !pt-0`}>
          <div className={`${wrap} flex flex-wrap gap-12`}>
            <div className="min-w-0 flex-[1_1_360px]">
              <h2 className="landing-h2">Rules decide. AI explains.</h2>
              <p className="mt-4 text-[17px] leading-7 text-forest-muted">
                Your verdict comes from fixed, published rules, so the same numbers always give the same answer. AI only
                writes the explanation you read afterwards, and answers your questions about it.
              </p>
              <div className="mt-6">
                <LinkButton label="Read our methodology" variant="secondary" href="/methodology" />
              </div>
            </div>
            <Card elevation="low" padding={6} className="min-w-0 flex-[1_1_480px]">
              {FACTOR_LABELS.map(([key, label, weight], i) => (
                <div
                  key={key}
                  className={`flex justify-between gap-6 py-[18px] ${i > 0 ? "border-t border-forest-line" : "pt-0"} ${i === FACTOR_LABELS.length - 1 ? "pb-0" : ""}`}
                >
                  <div>
                    <p className="text-[17px] font-bold">{label}</p>
                    <p className="mt-1 text-sm leading-[21px] text-forest-muted">{FACTOR_NOTES[key]}</p>
                  </div>
                  <p className="text-xl font-bold tabular-nums text-forest-700">{weight}%</p>
                </div>
              ))}
            </Card>
          </div>
        </section>

        {/* Your data */}
        <section id="data" className={`${sec} !pt-0`}>
          <div className={wrap}>
            <div className="flex flex-wrap gap-10 on-dark rounded-[28px] bg-forest-900 p-8 text-white md:p-12">
              <div className="min-w-0 flex-[1_1_300px]">
                <h2 className="landing-h2">Built to forget you.</h2>
                <p className="mt-4 text-[17px] leading-7 text-forest-mist">
                  We only keep what we need to produce your result, and only for as long as it takes.
                </p>
              </div>
              <div className="grid min-w-0 flex-[1_1_480px] gap-7 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
                {DATA_POINTS.map(({ icon: Icon, title, body }) => (
                  <div key={title}>
                    <Icon className="h-[26px] w-[26px] text-forest-400" strokeWidth={1.6} aria-hidden="true" />
                    <h3 className="mt-3 text-[17px] font-bold">{title}</h3>
                    <p className="mt-1.5 text-[15px] leading-[23px] text-forest-mist">{body}</p>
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
            <Card elevation="low" padding={4} className="mt-8">
              {FAQS.map(([q, a], i) => (
                <div key={q} className={`py-3 ${i > 0 ? "border-t border-forest-line" : "pt-0"} ${i === FAQS.length - 1 ? "pb-0" : ""}`}>
                  <Collapsible defaultIsOpen={i === 0} trigger={<span className="text-[17px] font-bold">{q}</span>}>
                    <p className="pb-2 text-base leading-[26px] text-forest-muted">{a}</p>
                  </Collapsible>
                </div>
              ))}
            </Card>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="pb-24">
          <div className={wrap}>
            <div className={`${cardBox} flex flex-col items-center gap-6 rounded-[28px] px-8 py-14 text-center`}>
              <h2 className="landing-h2">Know where you stand in 10 minutes.</h2>
              <LinkButton label="Start your assessment" variant="primary" size="lg" href={START} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
