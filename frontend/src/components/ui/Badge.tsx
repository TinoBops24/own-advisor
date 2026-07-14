// TailAdmin Badge, re-themed to DESIGN.md tokens.

import React from "react";

type BadgeColor = "primary" | "error" | "warning" | "neutral";
type BadgeVariant = "light" | "solid";

interface BadgeProps {
  color?: BadgeColor;
  variant?: BadgeVariant;
  startIcon?: React.ReactNode;
  children: React.ReactNode;
}

const STYLES: Record<BadgeVariant, Record<BadgeColor, string>> = {
  light: {
    primary: "bg-primary-container text-on-primary-container",
    error: "bg-error-container text-on-error-container",
    warning: "bg-tertiary-container text-on-tertiary-container",
    neutral: "bg-surface-container-high text-on-surface-variant",
  },
  solid: {
    primary: "bg-primary text-on-primary",
    error: "bg-error text-on-error",
    warning: "bg-tertiary text-on-tertiary",
    neutral: "bg-inverse-surface text-inverse-on-surface",
  },
};

export default function Badge({
  color = "primary",
  variant = "light",
  startIcon,
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium ${STYLES[variant][color]}`}
    >
      {startIcon}
      {children}
    </span>
  );
}
