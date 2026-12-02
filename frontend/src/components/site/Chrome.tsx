"use client";

// Glasshouse nav, mobile menu, footer and logo, shared by the landing page and the text pages

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Menu } from "lucide-react";

const START = "/assessment/1";

export type SitePageName = "methodology" | "privacy" | "terms";

// On the landing page the sections are on the same page; elsewhere they link back to it
function navLinks(onLanding: boolean): [string, string][] {
  const home = onLanding ? "" : "/";
  return [
    [`${home}#tools`, "Tools"],
    [`${home}#how`, "How it works"],
    [onLanding ? "#methodology" : "/methodology", "Methodology"],
    [`${home}#data`, "Your data"],
    [`${home}#faq`, "FAQ"],
  ];
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#0B2620" />
      <path d="M11 23 L24 12.5 L37 23 M14.5 20.5 V36 H33.5 V20.5" fill="none" stroke="#3FE0AE" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 32v-3 M24 32v-6 M28 32v-9" stroke="#3FE0AE" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function SiteNav({ onLanding = false, current, onRetake }: { onLanding?: boolean; current?: SitePageName; onRetake?: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = navLinks(onLanding);
  const isCurrent = (href: string) => (current && href === `/${current}` ? "page" : undefined);
  // Retaking clears the result, so check first rather than lose it to a stray tap
  const retake = onRetake
    ? (event: React.MouseEvent) => {
        if (window.confirm("Start a new assessment? Your current result will be cleared.")) onRetake();
        else event.preventDefault();
      }
    : undefined;

  return (
    <>
      <nav className="w nav" aria-label="Primary">
        <Link className="brand" href="/">
          <Logo />
          Buy or Rent Advisor
        </Link>
        <ul className="links">
          {links.map(([href, label]) => (
            <li key={href}>
              <a href={href} aria-current={isCurrent(href)}>
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="nav-end">
          <Link className="btn btn-quiet start-top" href={START} onClick={retake}>
            {onRetake ? "Retake assessment" : "Start assessment"}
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
            {links.map(([href, label]) => (
              <li key={href}>
                <a href={href} aria-current={isCurrent(href)} onClick={() => setMenuOpen(false)}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Link className="btn btn-light" href={START} onClick={retake}>
            {onRetake ? "Retake assessment" : "Start your assessment"}
            <ArrowRight className="ic" aria-hidden="true" />
          </Link>
        </div>
      )}
    </>
  );
}

export function SiteFooterGlass({ onLanding = false, current }: { onLanding?: boolean; current?: SitePageName }) {
  const home = onLanding ? "" : "/";
  const page = (name: SitePageName) => (current === name ? "page" : undefined);
  return (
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
          <li><a href={`${home}#tools`}>Tools</a></li>
          <li><a href={`${home}#how`}>How it works</a></li>
          <li><Link href="/methodology" aria-current={page("methodology")}>Methodology</Link></li>
          <li><Link href="/privacy" aria-current={page("privacy")}>Privacy notice</Link></li>
          <li><Link href="/terms" aria-current={page("terms")}>Terms of use</Link></li>
        </ul>
      </div>
      <div className="w">
        <div className="legal">
          <p>Buy or Rent Advisor is a decision aid, not financial advice, and is not a registered financial services provider. © 2026 Tinomudai Bopoto</p>
        </div>
      </div>
    </footer>
  );
}
