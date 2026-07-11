// Borderless label/value rows with subtle dividers.
// Labels in Inter, values in JetBrains Mono, per DESIGN.md.

export interface Metric {
  label: string;
  value: string;
}

export default function MetricStrip({ title, items }: { title: string; items: Metric[] }) {
  return (
    <section className="rounded-lg bg-surface-container p-6 shadow-card">
      <h2 className="font-mono text-label-caps uppercase text-on-surface-variant">{title}</h2>
      <dl className="mt-3">
        {items.map((item, i) => (
          <div
            key={item.label}
            className={`flex items-center justify-between py-3 ${
              i > 0 ? "border-t border-outline-variant/60" : ""
            }`}
          >
            <dt className="text-on-surface-variant">{item.label}</dt>
            <dd className="font-mono text-data-md text-on-surface">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
