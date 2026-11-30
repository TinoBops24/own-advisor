"use client";

import { useId, type MouseEvent } from "react";
import { RotateCcw } from "lucide-react";
import { Verdict } from "@/lib/api-client";

// Affordability checks can override the direction implied by the score.
export function tiltFor(score: number, verdict: Verdict): number {
  const distance = Math.min(30, Math.max(4, (Math.abs(score - 50) / 50) * 30));
  if (verdict === "buy") return -distance;
  if (verdict === "rent") return distance;
  return Math.max(-3, Math.min(3, -((score - 50) / 50) * 30));
}

const TICKS = Array.from({ length: 25 }, (_, index) => (index - 12) * 3);

export default function HeroScale({
  score,
  verdict,
}: {
  score: number;
  verdict: Verdict;
}) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  const tilt = tiltFor(score, verdict);
  const leaning = verdict === "buy" ? "towards Buy" : verdict === "rent" ? "towards Rent" : "within the close-call band";
  const replay = (event: MouseEvent<HTMLButtonElement>) => {
    const root = event.currentTarget.closest("[data-bal]");
    if (!root) return;
    root.classList.add("balance-reset");
    root.getBoundingClientRect();
    root.classList.remove("balance-reset");
  };

  return (
    <figure className="scale-stage" style={{ ["--tilt" as string]: `${tilt}deg` }}>
      <button type="button" onClick={replay} aria-label="Replay the scale" title="Replay the scale" className="bal-replay scale-replay">
        <RotateCcw width={16} height={16} aria-hidden="true" />
      </button>
      <svg viewBox="0 0 560 402" width="100%" role="img" aria-label={`A balance scale tipped ${leaning}`}>
        <defs>
          <linearGradient id={`${id}-silver`}>
            <stop stopColor="#58635d" /><stop offset=".16" stopColor="#c5cdc6" />
            <stop offset=".35" stopColor="#fcfdf7" /><stop offset=".64" stopColor="#b8c0b7" />
            <stop offset=".85" stopColor="#e8ece3" /><stop offset="1" stopColor="#68746c" />
          </linearGradient>
          <linearGradient id={`${id}-champagne`} x2=".15" y2="1">
            <stop stopColor="#fff8e9" /><stop offset=".38" stopColor="#e0cfb0" />
            <stop offset=".62" stopColor="#b7a384" /><stop offset=".84" stopColor="#e2d1b3" />
            <stop offset="1" stopColor="#897758" />
          </linearGradient>
          <linearGradient id={`${id}-glass`} x2=".32" y2="1">
            <stop stopColor="#fbfffa" stopOpacity=".85" /><stop offset=".42" stopColor="#cbd9d1" stopOpacity=".58" />
            <stop offset="1" stopColor="#819b90" stopOpacity=".84" />
          </linearGradient>
          <linearGradient id={`${id}-smoke`} x2=".6" y2="1">
            <stop stopColor="#a0b6a9" /><stop offset=".46" stopColor="#567669" /><stop offset="1" stopColor="#233e35" />
          </linearGradient>
          <radialGradient id={`${id}-shadow`}>
            <stop stopColor="#233e35" stopOpacity=".28" /><stop offset="1" stopColor="#233e35" stopOpacity="0" />
          </radialGradient>
          <filter id={`${id}-soft`} x="-.3" y="-.8" width="1.6" height="2.6">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        {/* The dial is fixed. Its pointer shares the beam's axle. */}
        <path d="M206 54 A113 113 0 0 1 354 54 L336 78 A84 84 0 0 0 224 78 Z"
          fill={paint("glass")} stroke="#fafffa" />
        <path d="M211 58 A107 107 0 0 1 349 58 M221 75 A89 89 0 0 1 339 75"
          fill="none" stroke="#94a299" strokeWidth=".75" />
        <g stroke="#55695f">
          {TICKS.map((angle, index) => (
            <line key={angle} x1="280" y1={index % 4 === 0 ? 42 : 46} x2="280" y2="35"
              strokeWidth={index % 4 === 0 ? 1.6 : .8} transform={`rotate(${angle} 280 140)`} />
          ))}
        </g>
        <path d="M274 51 A89 89 0 0 1 286 51" fill="none" stroke="#315b4b" strokeWidth="2.5" />
        <g fill="#3f544a" fontSize="15" fontWeight="600" textAnchor="middle">
          <text x="280" y="18">Close call</text>
          <text x="193" y="76">Buy</text>
          <text x="367" y="76">Rent</text>
        </g>

        <ellipse cx="287" cy="378" rx="170" ry="18" fill={paint("shadow")} filter={paint("soft")} />
        <path d="M190 355 H370 L384 367 V373 Q384 377 375 378 H185 Q176 377 176 373 V367 Z"
          fill={paint("smoke")} stroke="#789187" />
        <path d="M190 351 H370 L384 365 Q385 368 375 369 H185 Q175 368 176 365 Z" fill={paint("glass")} stroke="#f8fff9" />
        <path d="M188 369 H372 M198 354 H362" stroke="#f4fcf6" strokeOpacity=".68" />
        <ellipse cx="280" cy="358" rx="53" ry="8" fill={paint("shadow")} />
        <path d="M267 140 H293 L290 332 Q290 346 309 350 V356 H251 V350 Q270 346 270 332 Z"
          fill={paint("silver")} stroke="#87938a" />
        <path d="M276 157 V332 Q276 348 267 351" fill="none" stroke="#fff" strokeOpacity=".65" />
        <path d="M252 355 H308" stroke={paint("champagne")} strokeWidth="3" />

        <g className="bal-beam">
          <path d="M276 146 L278.8 57 L280 39 L281.2 57 L284 146 Z" fill="#264f40" />
          <path d="M280 48 L280 125" stroke="#aec7b9" strokeWidth=".8" />
          <path d="M100 135 Q183 140 253 133 Q280 129 307 133 Q377 140 460 135 L460 144
            Q374 145 307 147 Q280 150 253 147 Q186 145 100 144 Z" fill={paint("champagne")} stroke="#a59579" />
          <path d="M106 137 Q183 142 253 135 Q280 131 307 135 Q377 142 454 137" fill="none" stroke="#fff9eb" />

          {[100, 460].map((x) => (
            <g key={x} className={x === 100 ? "bal-hang-l" : "bal-hang-r"}>
              <g transform={`translate(${x} 0)`}>
                <path d="M0 145 L-51 248 M0 145 L50 248 M0 145 L13 240" fill="none" stroke="#899b90" strokeWidth="1.25" />
                <path d="M0 146 L-50 247" stroke="#fcfffc" strokeWidth=".55" />
                <g transform="translate(0 -15)">
                  <ellipse cy="265" rx="58" ry="12" fill={paint("smoke")} />
                  <ellipse cy="262" rx="58" ry="10" fill={paint("glass")} stroke="#edf7f0" />
                  <ellipse cx="3" cy="263" rx="39" ry="6" fill={paint("shadow")} />
                  {x === 100 ? (
                    <g className="bal-drop-buy">
                      <path d="M-29 228 L0 203 L30 228 V262 H-29 Z" fill={paint("glass")} stroke="#698579" />
                      <path d="M30 228 L50 218 V252 L30 262 Z" fill={paint("smoke")} stroke="#648175" />
                      <path d="M0 202 L20 192 L52 217 L30 230 Z" fill={paint("silver")} stroke="#829386" />
                      <path d="M-33 228 L0 202 L32 228 L30 232 L0 208 L-30 232 Z" fill={paint("champagne")} stroke="#99896d" />
                      <path d="M-25 257 H27 M0 212 L26 232" stroke="#fafff7" strokeOpacity=".9" />
                      <path d="M-17 239 H-6 V249 H-17 Z M9 239 H20 V249 H9 Z M-3 247 H6 V262 H-3 Z"
                        fill="#406457" stroke="#e5f1e9" strokeWidth=".8" />
                      <path d="M-11.5 239 V249 M14.5 239 V249 M-17 244 H-6 M9 244 H20" stroke="#c5d9cd" strokeWidth=".65" />
                      <path d="M34 233 L45 227 V238 L34 244 Z" fill="#254b3c" stroke="#a7bdb0" />
                    </g>
                  ) : (
                    <g className="bal-drop-rent">
                      <g transform="rotate(-13 0 252)">
                        <path d="M-13 248 H32 L39 252 L34 257 H28 V261 H22 V257 H16 V261 H11 V257 H-14 Z"
                          fill={paint("champagne")} stroke="#8a7758" strokeWidth="1.2" />
                        <path d="M-10 250 H32 M-6 254 H24" stroke="#fff5de" strokeOpacity=".8" />
                        <path d="M-13 241 Q-9 245 -9 252 Q-9 262 -21 264 Q-36 265 -40 254 Q-43 244 -33 238 Q-23 232 -13 241 Z
                          M-29 242 Q-36 244 -35 251 Q-34 258 -27 258 Q-18 258 -18 251 Q-18 243 -29 242 Z"
                          fill={paint("champagne")} fillRule="evenodd" stroke="#8a7758" strokeWidth="1.2" />
                        <path d="M-38 248 Q-35 238 -26 238 Q-20 238 -15 242" fill="none" stroke="#fff8e8" />
                      </g>
                    </g>
                  )}
                  <path d="M-58 263 Q-48 284 0 285 Q48 284 58 263 Q27 275 0 274 Q-29 274 -58 263 Z"
                    fill={paint("glass")} stroke="#809e91" strokeWidth=".85" />
                  <path d="M-56 264 Q0 283 56 264" fill="none" stroke="#fbfff9" strokeWidth="1.2" />
                </g>
                <circle cy="140" r="6" fill={paint("silver")} stroke="#8c978e" />
                <circle cy="140" r="2" fill="#527162" />
              </g>
            </g>
          ))}
        </g>
        <circle cx="280" cy="140" r="15" fill={paint("silver")} stroke="#849287" />
        <circle cx="280" cy="140" r="10" fill={paint("champagne")} stroke="#fff7e7" />
        <circle cx="280" cy="140" r="5" fill="#335849" />
        <path d="M277 140 H283" stroke="#bdd1c4" strokeWidth=".8" />
      </svg>
    </figure>
  );
}
