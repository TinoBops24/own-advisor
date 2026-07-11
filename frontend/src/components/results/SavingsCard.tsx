// High-contrast mint card for a single positive figure.

import { TrendingUp } from "lucide-react";

interface SavingsCardProps {
  label: string;
  value: string;
  note?: string;
}

export default function SavingsCard({ label, value, note }: SavingsCardProps) {
  return (
    <section className="rounded-lg bg-primary p-6 text-on-primary shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="font-mono text-label-caps uppercase">{label}</h2>
        <TrendingUp className="h-4 w-4" aria-hidden="true" />
      </div>
      <p className="mt-3 font-mono text-data-lg">{value}</p>
      {note && <p className="mt-1 text-sm opacity-80">{note}</p>}
    </section>
  );
}
