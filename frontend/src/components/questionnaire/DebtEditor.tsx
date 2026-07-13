"use client";

import { Plus, Trash2 } from "lucide-react";
import { DebtAnswer, DebtType } from "@/lib/questions";
import CurrencyInput from "./CurrencyInput";

const DEBT_TYPES: { value: DebtType; label: string }[] = [
  { value: "vehicle_finance", label: "Vehicle finance" },
  { value: "personal_loan", label: "Personal loan" },
  { value: "credit_card", label: "Credit card" },
  { value: "retail_account", label: "Retail or store account" },
  { value: "student_loan", label: "Student loan" },
  { value: "existing_home_loan", label: "Existing home loan" },
  { value: "other", label: "Other debt" },
];

export default function DebtEditor({
  debts,
  onChange,
}: {
  debts: DebtAnswer[];
  onChange: (debts: DebtAnswer[]) => void;
}) {
  function update(id: string, changes: Partial<DebtAnswer>) {
    onChange(debts.map((debt) => (debt.id === id ? { ...debt, ...changes } : debt)));
  }

  function addDebt() {
    onChange([
      ...debts,
      {
        id: crypto.randomUUID(),
        debt_type: "personal_loan",
        monthly_repayment: null,
        remaining_months: null,
        ongoing: false,
      },
    ]);
  }

  return (
    <div className="flex flex-col gap-4">
      {debts.length === 0 && (
        <div className="rounded-md border border-outline-variant bg-surface-container-low p-4">
          <p className="font-semibold text-on-surface">No debts added</p>
          <p className="mt-1 text-sm text-on-surface-variant">
            Leave this empty if you have no monthly debt repayments.
          </p>
        </div>
      )}

      {debts.map((debt, index) => (
        <fieldset key={debt.id} className="rounded-md border border-outline-variant p-4">
          <div className="flex items-center justify-between">
            <legend className="font-semibold text-on-surface">Debt {index + 1}</legend>
            <button
              type="button"
              onClick={() => onChange(debts.filter((item) => item.id !== debt.id))}
              className="flex min-h-11 min-w-11 items-center justify-center rounded text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              aria-label={`Remove debt ${index + 1}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <label className="mt-3 block">
            <span className="font-mono text-label-caps uppercase text-on-surface-variant">
              Debt type
            </span>
            <select
              value={debt.debt_type}
              onChange={(event) => update(debt.id, { debt_type: event.target.value as DebtType })}
              className="mt-2 min-h-11 w-full rounded border border-outline-variant bg-surface px-4 py-3 text-on-surface focus:border-primary focus:outline-none"
            >
              {DEBT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <CurrencyInput
              value={debt.monthly_repayment}
              onChange={(monthly_repayment) => update(debt.id, { monthly_repayment })}
              label="Monthly repayment"
              suffix="/ month"
            />
            {!debt.ongoing && (
              <CurrencyInput
                value={debt.remaining_months}
                onChange={(remaining_months) => update(debt.id, { remaining_months })}
                label="Remaining repayment period"
                prefix=""
                suffix="months"
              />
            )}
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm text-on-surface">
            <input
              type="checkbox"
              checked={debt.ongoing}
              onChange={(event) =>
                update(debt.id, {
                  ongoing: event.target.checked,
                  remaining_months: event.target.checked ? null : debt.remaining_months,
                })
              }
              className="h-5 w-5 accent-[#2ED9A3]"
            />
            Ongoing or revolving debt with no fixed end date
          </label>
        </fieldset>
      ))}

      <button
        type="button"
        onClick={addDebt}
        className="flex min-h-11 items-center justify-center gap-2 rounded border border-outline-variant bg-surface px-5 py-3 font-semibold text-on-surface hover:bg-surface-container-low"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add a debt
      </button>
    </div>
  );
}
