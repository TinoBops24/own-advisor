"use client";

// Small ⓘ button that reveals a short explanation on hover, focus, or tap

import { useId } from "react";

export default function InfoTip({ label, tip }: { label: string; tip: string }) {
  const id = useId();
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        className="rounded-full text-on-surface-variant/70 transition-colors hover:text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 9.25v4.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="10" cy="6.5" r="1" fill="currentColor" />
        </svg>
      </button>
      <span
        role="tooltip"
        id={id}
        // Opens to the right of the icon: the icons sit beside labels on the left, so a centred tip would clip off phone screens
        className="pointer-events-none invisible absolute bottom-full left-0 z-10 mb-2 w-max max-w-[min(16rem,75vw)] rounded-md bg-inverse-surface px-3 py-2 text-xs font-normal leading-5 text-inverse-on-surface opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100"
      >
        {tip}
      </span>
    </span>
  );
}
