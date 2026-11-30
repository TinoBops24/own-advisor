// Staged checklist shown while the pipeline runs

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
      <div className="flex justify-between text-[13px] font-semibold text-forest-900">
        <span>Analysing</span>
        <span className="tabular-nums">{Math.round(percentComplete)}%</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-forest-line">
        <div
          className="h-full rounded-full bg-forest-400 motion-safe:transition-all motion-safe:duration-500"
          style={{ width: `${percentComplete}%` }}
        />
      </div>
      <ul className="mt-6 flex flex-col gap-3">
        {stages.map((stage) => (
          <li key={stage.label} className="flex items-center gap-3">
            <span
              className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full ${
                stage.status === "complete"
                  ? "bg-forest-400 text-forest-900"
                  : stage.status === "active"
                    ? "ring-2 ring-inset ring-forest-400 motion-safe:animate-pulse"
                    : "bg-white ring-1 ring-inset ring-forest-line"
              }`}
            >
              {stage.status === "complete" && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
            </span>
            <span
              className={
                `text-[15px] ${stage.status === "pending" ? "text-forest-muted" : stage.status === "active" ? "font-semibold text-forest-900" : "text-forest-900"}`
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
