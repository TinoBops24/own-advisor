"use client";

// ZAR input with space-separated thousands
// Also covers the years field via an empty prefix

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
  // Strip pasted formatting before parsing
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const digits = event.target.value.replace(/[^\d]/g, "");
    onChange(digits === "" ? null : parseInt(digits, 10));
  }

  return (
    <label className="block">
      <span className="text-sm font-semibold text-forest-900">{label}</span>
      <span className="mt-2 flex h-[58px] items-center gap-3 rounded-xl bg-white px-4 ring-1 ring-inset ring-[#9AA8A1] transition-shadow focus-within:ring-2 focus-within:ring-forest-700">
        {prefix && <span className="text-xl font-semibold text-forest-muted">{prefix}</span>}
        <input
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={value === null ? "" : formatWithSpaces(value)}
          onChange={handleChange}
          placeholder="0"
          className="w-full bg-transparent text-2xl font-medium tabular-nums tracking-[-0.01em] text-forest-900 outline-none placeholder:text-forest-muted/50"
        />
        {suffix && (
          <span className="shrink-0 text-sm text-on-surface-variant">{suffix}</span>
        )}
      </span>
    </label>
  );
}
