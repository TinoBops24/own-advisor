// TailAdmin Button, re-themed to DESIGN.md tokens.

import React, { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode;
  size?: "sm" | "md";
  variant?: "primary" | "outline";
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}

export default function Button({
  children,
  size = "md",
  variant = "primary",
  startIcon,
  endIcon,
  onClick,
  type = "button",
  disabled = false,
  className = "",
}: ButtonProps) {
  const sizeClasses = { sm: "px-4 py-2.5 text-sm", md: "px-6 py-3 text-sm" };
  const variantClasses = {
    primary:
      "bg-primary text-on-primary hover:opacity-90 disabled:bg-surface-container-highest disabled:text-on-surface-variant",
    outline:
      "bg-surface text-on-surface ring-1 ring-inset ring-outline-variant hover:bg-surface-container-low",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-surface ${sizeClasses[size]} ${variantClasses[variant]} ${disabled ? "cursor-not-allowed" : ""} ${className}`}
    >
      {startIcon}
      {children}
      {endIcon}
    </button>
  );
}
