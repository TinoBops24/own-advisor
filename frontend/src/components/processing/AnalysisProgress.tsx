// Staged checklist shown while the pipeline runs.
// Static presentation, safe under prefers-reduced-motion.

import { Check } from "lucide-react";

export interface AnalysisStage {
  label: string;
  status: "complete" | "active" | "pending";
}

interface AnalysisProgressProps {
  stages: AnalysisStage[];
  percentComplete: number;
}

export default function AnalysisProgress({ stages, percentComplete }: AnalysisProgressProps) {
  return (
    <div aria-live="polite">
      <div className="flex justify-between font-mono text-label-caps uppercase text-on-surface-variant">
        <span>Analysing</span>
        <span>{Math.round(percentComplete)}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-container-highest">
        <div
          className="h-full rounded-full bg-primary motion-safe:transition-all motion-safe:duration-500"
          style={{ width: `${percentComplete}%` }}
        />
      </div>
      <ul className="mt-6 flex flex-col gap-3">
        {stages.map((stage) => (
          <li key={stage.label} className="flex items-center gap-3">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                stage.status === "complete"
                  ? "bg-primary text-on-primary"
                  : stage.status === "active"
                    ? "border-2 border-primary motion-safe:animate-pulse"
                    : "border-2 border-outline-variant"
              }`}
            >
              {stage.status === "complete" && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            </span>
            <span
              className={
                stage.status === "pending" ? "text-on-surface-variant" : "text-on-surface"
              }
            >
              {stage.label}
              {stage.status === "active" && "…"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
