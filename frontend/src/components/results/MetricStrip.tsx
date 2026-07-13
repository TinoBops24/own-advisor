export interface Metric {
  label: string;
  value: string;
}

// Bare label/value rows, for embedding inside Card or Disclosure bodies.
export function MetricList({ items }: { items: Metric[] }) {
  return (
    <dl>
      {items.map((item, i) => (
        <div
          key={item.label}
          className={`flex items-center justify-between gap-5 py-3 ${
            i > 0 ? "border-t border-outline-variant/60" : ""
          }`}
        >
          <dt className="text-sm leading-6 text-on-surface-variant">{item.label}</dt>
          <dd className="shrink-0 font-mono text-data-md text-on-surface">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function MetricStrip({
  title,
  desc,
  items,
}: {
  title: string;
  desc?: string;
  items: Metric[];
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-sm">
      <header className="px-5 py-4 sm:px-6">
        <h2 className="text-lg font-semibold text-on-surface">{title}</h2>
        {desc && <p className="mt-1 text-sm text-on-surface-variant">{desc}</p>}
      </header>
      <div className="border-t border-outline-variant/70 px-5 pb-2 pt-1 sm:px-6">
        <MetricList items={items} />
      </div>
    </section>
  );
}
