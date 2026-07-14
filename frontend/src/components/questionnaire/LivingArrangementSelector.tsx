"use client";

import { LivingArrangement } from "@/lib/questions";

const OPTIONS: { value: LivingArrangement; label: string }[] = [
  { value: "renting", label: "I am currently a tenant" },
  { value: "paying_mortgage", label: "I own my home and I am paying off a home loan" },
  { value: "own_outright", label: "I own my home outright" },
];

export default function LivingArrangementSelector({
  value,
  onChange,
}: {
  value: LivingArrangement | null;
  onChange: (value: LivingArrangement) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Current living arrangement" className="flex flex-col gap-3">
      {OPTIONS.map((option) => {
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
            <input
              type="radio"
              name="living-arrangement"
              checked={selected}
              onChange={() => onChange(option.value)}
              className="h-5 w-5 accent-[#2ED9A3]"
            />
            <span className="font-semibold text-on-surface">{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}
