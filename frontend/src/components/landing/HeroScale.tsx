"use client";

// Balance scale that tips to a verdict. Motion lives in globals.css (.bal-*); the resting style is the answer

import { useRef } from "react";
import { RotateCcw } from "lucide-react";
import { Verdict } from "@/lib/api-client";

// Direction comes from the verdict (an affordability check can override the score);
// distance from how far the score is from 50. A close call stays inside the middle band
export function tiltFor(score: number, verdict: Verdict): number {
  const distance = Math.min(30, Math.max(4, (Math.abs(score - 50) / 50) * 30));
  if (verdict === "buy") return -distance;
  if (verdict === "rent") return distance;
  return Math.max(-3, Math.min(3, -((score - 50) / 50) * 30));
}

const TICKS = [-36, -30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36].map((deg) => {
  const r = (deg * Math.PI) / 180;
  const major = deg === 0 || Math.abs(deg) === 36;
  const inner = major ? 90 : 96;
  return {
    deg,
    major,
    x1: 280 + inner * Math.sin(r),
    y1: 140 - inner * Math.cos(r),
    x2: 280 + 104 * Math.sin(r),
    y2: 140 - 104 * Math.cos(r),
  };
});

const label = { fontFamily: "inherit", fontWeight: 700 } as const;

export default function HeroScale({
  score,
  verdict,
  showReplay = true,
  className = "",
}: {
  score: number;
  verdict: Verdict;
  showReplay?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const tilt = tiltFor(score, verdict);
  const leaning = verdict === "buy" ? "towards Buy" : verdict === "rent" ? "towards Rent" : "level, in the too-close-to-call band";

  // Restart every animation in the scale (and its readout, when it shares the wrapper) from its first frame
  const replay = () => {
    const root = ref.current?.closest("[data-bal]") ?? ref.current;
    root?.getAnimations({ subtree: true }).forEach((animation) => {
      animation.cancel();
      animation.play();
    });
  };

  return (
    <div ref={ref} className={`relative ${className}`} style={{ ["--tilt" as string]: `${tilt}deg` }}>
      {showReplay && (
        <button
          type="button"
          onClick={replay}
          aria-label="Replay the scale"
          className="bal-replay absolute right-0 top-0 inline-flex h-9 w-9 items-center justify-center rounded-full border border-forest-line text-forest-muted hover:bg-forest-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest-700"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      <svg viewBox="0 0 560 410" width="100%" role="img" aria-label={`A balance scale tipped ${leaning}`} className="block overflow-visible">
        <path d="M218.9 55.9 A104 104 0 0 1 341.1 55.9" fill="none" stroke="#A9C2B8" strokeWidth="1.5" />
        <g stroke="#A9C2B8" strokeLinecap="round">
          {TICKS.map((t) => (
            <line key={t.deg} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} strokeWidth={t.major ? 2 : 1.25} />
          ))}
        </g>
        <path d="M274.1 28.2 A112 112 0 0 1 285.9 28.2" fill="none" stroke="#3FE0AE" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
        <text x="280" y="16" textAnchor="middle" fill="#55625C" fontSize="12" style={{ fontFamily: "inherit", fontWeight: 600 }}>
          Too close to call
        </text>
        <text x="206" y="68" textAnchor="end" fill="#0F1A17" fontSize="14" style={label}>
          Buy
        </text>
        <text x="354" y="68" textAnchor="start" fill="#0F1A17" fontSize="14" style={label}>
          Rent
        </text>

        <ellipse cx="280" cy="404" rx="150" ry="6" fill="#0B2620" fillOpacity=".08" />
        <rect x="274" y="140" width="12" height="236" fill="#1F4238" />
        <path d="M206 392 Q206 372 228 372 H332 Q354 372 354 392 Z" fill="#1F4238" />
        <rect x="186" y="390" width="188" height="12" rx="6" fill="#2A6B59" />

        {/* Beam, needle and pans rotate together about the pivot */}
        <g className="bal-beam">
          <line x1="280" y1="140" x2="280" y2="54" stroke="#0B2620" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="280" cy="54" r="3.5" fill="#0B2620" />
          <rect x="92" y="135" width="376" height="10" rx="5" fill="#0B2620" />
          <g className="bal-hang-l">
            <path d="M100 140 L42 268 M100 140 L158 268" stroke="#A9C2B8" strokeWidth="1.5" fill="none" />
            <g className="bal-drop-buy">
              <polygon points="66,238 100,208 134,238" fill="#3FE0AE" />
              <rect x="74" y="236" width="52" height="32" fill="#3FE0AE" />
              <rect x="93" y="248" width="14" height="20" rx="1" fill="#0B2620" />
            </g>
            <path d="M30 268 H170 Q164 302 100 304 Q36 302 30 268 Z" fill="#1F4238" />
            <path d="M30 268 H170" stroke="#0B2620" strokeWidth="2" strokeLinecap="round" />
          </g>
          <g className="bal-hang-r">
            <path d="M460 140 L402 268 M460 140 L518 268" stroke="#A9C2B8" strokeWidth="1.5" fill="none" />
            <g className="bal-drop-rent">
              <circle cx="436" cy="253" r="11" fill="none" stroke="#3FE0AE" strokeWidth="6" />
              <path d="M447 253 H488 M478 253 V263 M487 253 V261" fill="none" stroke="#3FE0AE" strokeWidth="6" strokeLinecap="round" />
            </g>
            <path d="M390 268 H530 Q524 302 460 304 Q396 302 390 268 Z" fill="#1F4238" />
            <path d="M390 268 H530" stroke="#0B2620" strokeWidth="2" strokeLinecap="round" />
          </g>
          <circle cx="100" cy="140" r="7" fill="#ffffff" stroke="#0B2620" strokeWidth="2.5" />
          <circle cx="460" cy="140" r="7" fill="#ffffff" stroke="#0B2620" strokeWidth="2.5" />
        </g>

        <circle cx="280" cy="140" r="13" fill="#0B2620" stroke="#3FE0AE" strokeWidth="3" />
        <circle cx="280" cy="140" r="4" fill="#3FE0AE" />
      </svg>
    </div>
  );
}
