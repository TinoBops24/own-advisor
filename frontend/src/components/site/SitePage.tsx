// Glasshouse shell for the text pages: photo header, glass key figures, contents list beside one reading column

import Image from "next/image";
import Link from "next/link";
import { ReactNode } from "react";
import { getRates } from "@/lib/api-client";
import { longDate, rateFormat } from "@/lib/format";
import { SiteFooterGlass, SiteNav, SitePageName } from "./Chrome";
import Toc, { TocItem } from "./Toc";
import "@/app/glasshouse.css";
import "@/app/site-pages.css";

interface SitePageProps {
  current: SitePageName;
  title: string;
  intro: ReactNode;
  keys: { label: string; value: ReactNode }[];
  toc: TocItem[];
  children: ReactNode;
}

export default async function SitePage({ current, title, intro, keys, toc, children }: SitePageProps) {
  const rates = await getRates();

  return (
    <div className="gh site">
      <header className="top on-dark">
        <Image src="/images/glasshouse/d1-hero.jpg" alt="" fill priority sizes="100vw" className="top-img" />
        {rates && (
          <p className="rates num">
            <span>
              Prime lending rate <b>{rateFormat(rates.prime_rate)}</b>, checked {longDate(rates.prime_checked)}
            </span>
            {current !== "methodology" && <Link href="/methodology">Rates and assumptions</Link>}
          </p>
        )}
        <SiteNav current={current} />
        <div className="w">
          <div className="title">
            <h1>{title}</h1>
            <p className="intro">{intro}</p>
          </div>
        </div>
      </header>

      <div className="w">
        <dl className="keys gloss g-light num">
          {keys.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="w sp-read">
        <Toc items={toc} />
        <main>{children}</main>
      </div>

      <SiteFooterGlass current={current} />
    </div>
  );
}
