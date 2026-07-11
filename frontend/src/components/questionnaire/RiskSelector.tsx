"use client";

// Five-option radio list. Native inputs carry the ARIA semantics.

interface RiskOption {
  value: 1 | 2 | 3 | 4 | 5;
  title: string;
  description: string;
}

interface RiskSelectorProps {
  options: RiskOption[];
  value: number | null;
  onChange: (value: number) => void;
}

export default function RiskSelector({ options, value, onChange }: RiskSelectorProps) {
  return (
    <div role="radiogroup" aria-label="Financial risk appetite" className="flex flex-col gap-3">
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <label
            key={option.value}
            className={`flex min-h-11 cursor-pointer items-center gap-4 rounded-md border p-4 transition-colors ${
              selected
                ? "border-primary bg-primary-container/30"
                : "border-outline-variant bg-surface hover:bg-surface-container-low"
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-surface-container-high font-mono text-sm text-on-surface-variant">
              {option.value}
            </span>
            <span className="flex-1">
              <span className="block font-semibold text-on-surface">{option.title}</span>
              <span className="block text-sm text-on-surface-variant">{option.description}</span>
            </span>
            <input
              type="radio"
              name="risk-appetite"
              checked={selected}
              onChange={() => onChange(option.value)}
              className="h-5 w-5 accent-[#2ED9A3]"
            />
          </label>
        );
      })}
    </div>
  );
}
