"use client";

// ZAR input with space-separated thousands, e.g. "R 48 000".
// Also covers the years field via an empty prefix.

interface CurrencyInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  suffix?: string;
  prefix?: string;
  autoFocus?: boolean;
}

function formatWithSpaces(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export default function CurrencyInput({
  value,
  onChange,
  label,
  suffix,
  prefix = "R",
  autoFocus = false,
}: CurrencyInputProps) {
  // Strip pasted formatting before parsing.
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/[^\d]/g, "");
    onChange(digits === "" ? null : parseInt(digits, 10));
  }

  return (
    <label className="block">
      <span className="font-mono text-label-caps uppercase text-on-surface-variant">{label}</span>
      <span className="mt-2 flex items-center gap-3 rounded border border-outline-variant bg-surface px-4 py-3 focus-within:border-primary">
        {prefix && <span className="font-mono text-data-md text-on-surface-variant">{prefix}</span>}
        <input
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={value === null ? "" : formatWithSpaces(value)}
          onChange={handleChange}
          placeholder="0"
          className="w-full bg-transparent font-mono text-data-md text-on-surface outline-none placeholder:text-on-surface-variant/50"
        />
        {suffix && (
          <span className="shrink-0 text-sm text-on-surface-variant">{suffix}</span>
        )}
      </span>
    </label>
  );
}
