"use client";

interface YesNoToggleProps {
  value: boolean | null;
  onChange: (value: boolean) => void;
  label: string;
}

export default function YesNoToggle({ value, onChange, label }: YesNoToggleProps) {
  return (
    <div>
      <span className="font-mono text-label-caps uppercase text-on-surface-variant">{label}</span>
      <div role="group" aria-label={label} className="mt-2 flex gap-3">
        {[
          { option: true, text: "Yes" },
          { option: false, text: "No" },
        ].map(({ option, text }) => (
          <button
            key={text}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`min-h-11 flex-1 rounded border px-6 py-3 font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-on-surface ${
              value === option
                ? "border-primary bg-primary text-on-primary"
                : "border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
