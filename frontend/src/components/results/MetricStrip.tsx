import InfoTip from "@/components/ui/InfoTip";

export interface Metric {
  label: string;
  value: string;
  // Plain-language meaning, shown in an ⓘ tooltip beside the label
  tip?: string;
  // Small line under the label, e.g. "Our estimate"
  note?: string;
  // A total or result row: bold, with a rule above
  total?: boolean;
}

// Bare label/value rows, for embedding inside Card or Disclosure bodies
export function MetricList({ items }: { items: Metric[] }) {
  return (
    <dl>
      {items.map((item, i) => (
        <div
          key={item.label}
          className={`flex items-center justify-between gap-5 py-3 ${
            item.total ? "mt-1 border-t-2 border-on-surface" : i > 0 ? "border-t border-outline-variant/60" : ""
          }`}
        >
          <dt className={`text-sm leading-6 ${item.total ? "font-semibold text-on-surface" : "text-on-surface-variant"}`}>
            <span className="inline-flex items-center gap-1.5">
              {item.label}
              {item.tip && <InfoTip label={`What is ${item.label.toLowerCase()}?`} tip={item.tip} />}
            </span>
            {item.note && <span className="block text-xs text-on-surface-variant">{item.note}</span>}
          </dt>
          <dd
            className={`shrink-0 font-mono text-data-md tabular-nums text-on-surface ${item.total ? "font-semibold" : ""}`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function MetricStrip({
  title,
  desc,
  items,
  action,
  children,
}: {
  title: string;
  desc?: string;
  items: Metric[];
  // e.g. an "Ask" button for the results chat
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_4px_rgba(11,38,32,0.05),0_4px_8px_rgba(11,38,32,0.08)]">
      <header className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-lg font-semibold text-on-surface">{title}</h2>
          {desc && <p className="mt-1 text-sm text-on-surface-variant">{desc}</p>}
        </div>
        {action && <div className="flex-none">{action}</div>}
      </header>
      <div className="border-t border-forest-line px-5 pb-2 pt-1 sm:px-6">
        <MetricList items={items} />
        {children}
      </div>
    </section>
  );
}
