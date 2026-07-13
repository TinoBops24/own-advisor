// Progressive disclosure styled like Card, built on a native <details> so it
// needs no JavaScript and stays keyboard-accessible.

import React from "react";

interface DisclosureProps {
  summary: string;
  desc?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export default function Disclosure({
  summary,
  desc,
  defaultOpen = false,
  children,
}: DisclosureProps) {
  return (
    <details
      open={defaultOpen}
      className="group overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-sm"
    >
      <summary className="flex cursor-pointer select-none list-none items-center justify-between gap-4 px-5 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-lg font-semibold text-on-surface">{summary}</span>
          {desc && <span className="mt-1 block text-sm text-on-surface-variant">{desc}</span>}
        </span>
        <svg
          className="h-5 w-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m5 7.5 5 5 5-5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </summary>
      <div className="border-t border-outline-variant/70 p-5 sm:p-6">{children}</div>
    </details>
  );
}
