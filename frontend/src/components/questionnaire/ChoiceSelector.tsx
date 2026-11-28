"use client";

// Single-choice radio list for questions with named options

import { ChoiceOption } from "@/lib/questions";

interface ChoiceSelectorProps {
  name: string;
  label: string;
  options: ChoiceOption[];
  value: string | null;
  onChange: (value: string) => void;
}

export default function ChoiceSelector({ name, label, options, value, onChange }: ChoiceSelectorProps) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-3">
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
            <span className="flex-1">
              <span className="block font-semibold text-on-surface">{option.title}</span>
              {option.description && (
                <span className="block text-sm text-on-surface-variant">{option.description}</span>
              )}
            </span>
            <input
              type="radio"
              name={name}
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
