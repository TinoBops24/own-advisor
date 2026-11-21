// Header, readable column and footer for text pages (methodology, privacy, terms)

import Link from "next/link";
import { ReactNode } from "react";
import AppHeader from "@/components/layout/AppHeader";
import SiteFooter from "@/components/layout/SiteFooter";

export const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-forest-900";
export const primaryBtn = `inline-flex items-center justify-center gap-2.5 rounded-xl border border-transparent bg-forest-900 font-bold text-white transition hover:bg-forest-700 active:scale-[0.97] ${focusRing}`;

interface PageShellProps {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}

export default function PageShell({ title, intro, children }: PageShellProps) {
  return (
    <div className="min-w-0 bg-forest-canvas text-forest-ink">
      <AppHeader
        action={
          <Link href="/assessment/1" className={`${primaryBtn} min-h-11 px-5 text-[15px]`}>
            Start assessment
          </Link>
        }
      />
      <main className="mx-auto w-full max-w-[760px] px-4 py-16 md:px-8 md:py-24">
        <h1 className="landing-h1">{title}</h1>
        {intro && <p className="mt-5 text-[19px] leading-[30px] text-forest-muted">{intro}</p>}
        <div className="doc mt-12">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
