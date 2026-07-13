// Bordered card shell adapted from TailAdmin's ComponentCard structure.

import React from "react";

interface CardProps {
  title?: string;
  desc?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export default function Card({
  title,
  desc,
  action,
  className = "",
  bodyClassName = "",
  children,
}: CardProps) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-sm ${className}`}>
      {title && (
        <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-lg font-semibold text-on-surface">{title}</h3>
            {desc && <p className="mt-1 text-sm text-on-surface-variant">{desc}</p>}
          </div>
          {action}
        </div>
      )}
      <div
        className={`${title ? "border-t border-outline-variant/70" : ""} p-5 sm:p-6 ${bodyClassName}`}
      >
        {children}
      </div>
    </section>
  );
}
