// Dark footer shared by the landing, methodology and legal pages

import Link from "next/link";
import { getRates } from "@/lib/api-client";
import { rateFormat } from "@/lib/format";

const COLUMNS: [string, [string, string][]][] = [
  [
    "About",
    [
      ["/assessment/1", "Start assessment"],
      ["/#how", "How it works"],
      ["/methodology", "Methodology"],
      ["/#faq", "FAQ"],
    ],
  ],
  [
    "Legal",
    [
      ["/privacy", "Privacy notice"],
      ["/terms", "Terms of use"],
    ],
  ],
];

export default async function SiteFooter() {
  const rates = await getRates();
  const rateText = rates
    ? `an assumed prime rate of ${rateFormat(rates.prime_rate)}`
    : "the prime lending rate at the time of your assessment";

  return (
    <footer className="on-dark bg-forest-900 text-forest-mist">
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-10 pt-16 md:px-8">
        <div className="flex flex-wrap justify-between gap-10">
          <div className="flex-[1_1_280px]">
            <p className="text-lg font-bold text-white">Buy or Rent Advisor</p>
            <p className="mt-2.5 max-w-[320px] text-[15px] leading-6">
              A transparent way to weigh buying against renting in South Africa.
            </p>
          </div>
          <div className="flex flex-wrap gap-16">
            {COLUMNS.map(([heading, links]) => (
              <nav key={heading} aria-label={heading} className="flex flex-col gap-2.5 text-[15px]">
                <p className="mb-1 text-[13px] font-bold uppercase tracking-[0.1em] text-white">{heading}</p>
                {links.map(([href, label]) => (
                  <Link
                    key={href}
                    href={href}
                    className="rounded-md text-forest-mist no-underline hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest-400"
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            ))}
          </div>
        </div>
        <p className="mt-14 border-t border-forest-800 pt-6 text-[13px] leading-[21px] text-forest-sage">
          Buy or Rent Advisor is a decision-support tool. It is not a registered financial services provider and
          does not provide financial advice or home-loan approval. Figures are estimates based on the information
          you provide and {rateText}. © 2026 Buy or Rent Advisor.
        </p>
      </div>
    </footer>
  );
}
