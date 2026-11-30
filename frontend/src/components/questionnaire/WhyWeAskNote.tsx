// Small callout under a question field

import { Info } from "lucide-react";

export default function WhyWeAskNote({ text }: { text: string }) {
  return (
    <aside className="flex gap-3 rounded-xl bg-forest-tint px-4 py-3">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" aria-hidden="true" />
      <p className="text-sm leading-6 text-[#33433C]">
        <strong className="font-semibold text-forest-900">Why we ask: </strong>
        {text}
      </p>
    </aside>
  );
}
