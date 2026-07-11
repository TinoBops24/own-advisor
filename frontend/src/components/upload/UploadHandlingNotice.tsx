// Privacy checklist under the dropzone.

import { Check } from "lucide-react";

const POINTS = [
  "Analysed in-session, in the moment you upload it",
  "Never stored — deleted the second your results are ready",
  "Never shared with lenders, agents or third parties",
];

export default function UploadHandlingNotice() {
  return (
    <aside className="rounded-md border border-outline-variant bg-surface-container-low p-4">
      <p className="font-semibold text-on-surface">How we handle your document</p>
      <ul className="mt-2 flex flex-col gap-1.5">
        {POINTS.map((point) => (
          <li key={point} className="flex items-center gap-2 text-sm text-on-surface-variant">
            <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
    </aside>
  );
}
