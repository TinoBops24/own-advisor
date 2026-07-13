// TailAdmin's Alert variant API, re-themed to DESIGN.md tokens. Replaces the
// hand-rolled <aside> notices used for warnings and footnotes.

import React from "react";

type AlertVariant = "success" | "warning" | "error" | "info";

interface AlertProps {
  variant: AlertVariant;
  title?: string;
  children: React.ReactNode;
}

const STYLES: Record<AlertVariant, { container: string; icon: string; body: string }> = {
  success: {
    container: "border-primary/50 bg-primary-container/40",
    icon: "text-on-primary-container",
    body: "text-on-surface",
  },
  warning: {
    container: "border-tertiary/60 bg-tertiary-container/40",
    icon: "text-on-tertiary-container",
    body: "text-on-surface",
  },
  error: {
    container: "border-error/50 bg-error-container/40",
    icon: "text-error",
    body: "text-on-surface",
  },
  info: {
    container: "border-outline-variant bg-surface-container-low",
    icon: "text-on-surface-variant",
    body: "text-on-surface-variant",
  },
};

function Icon({ variant }: { variant: AlertVariant }) {
  if (variant === "success") {
    return (
      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="m6.9 10.3 2 2 4.2-4.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (variant === "info") {
    return (
      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 9.25v4.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="10" cy="6.5" r="1" fill="currentColor" />
      </svg>
    );
  }
  // Warning and error share the exclamation triangle.
  return (
    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 3.4 17.7 16.6H2.3L10 3.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10 8.2v3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="10" cy="13.9" r="0.9" fill="currentColor" />
    </svg>
  );
}

export default function Alert({ variant, title, children }: AlertProps) {
  const style = STYLES[variant];
  return (
    <aside className={`flex gap-3 rounded-2xl border p-5 ${style.container}`}>
      <span className={`mt-0.5 shrink-0 ${style.icon}`} aria-hidden="true">
        <Icon variant={variant} />
      </span>
      <div className="min-w-0 max-w-prose">
        {title && <p className="font-semibold leading-6 text-on-surface">{title}</p>}
        <div className={`text-sm leading-6 ${style.body} ${title ? "mt-1" : ""}`}>{children}</div>
      </div>
    </aside>
  );
}
