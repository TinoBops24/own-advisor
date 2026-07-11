// Small callout under a question field.

import { CircleHelp } from "lucide-react";

export default function WhyWeAskNote({ text }: { text: string }) {
  return (
    <aside className="flex gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4">
      <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
      <p className="text-sm leading-6 text-on-surface-variant">
        <strong className="font-semibold text-on-surface">Why we ask — </strong>
        {text}
      </p>
    </aside>
  );
}
