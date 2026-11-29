// Decorative illustrations for the "Where are you starting from?" cards.
// Animation classes (k-*, b-*, o-*) live in globals.css; each card sets --d for its stagger.

const svgProps = {
  viewBox: "0 0 380 220",
  width: "100%",
  height: 220,
  preserveAspectRatio: "xMidYMid slice",
  "aria-hidden": true,
  focusable: false,
  className: "block",
} as const;

function Window({ x, y, fill = "#174539" }: { x: number; y: number; fill?: string }) {
  return <rect x={x} y={y} width="16" height="14" fill={fill} />;
}

export function RentingArt() {
  return (
    <svg {...svgProps}>
      <rect width="380" height="220" fill="#12382F" />
      <path d="M0 150 L50 128 L95 100 L118 86 L262 84 L290 104 L340 126 L380 140 V220 H0 Z" fill="#174539" />
      <rect y="200" width="380" height="20" fill="#0E2E26" />
      <rect x="70" y="112" width="64" height="88" fill="#1D5C4B" />
      {[124, 148, 172].map((y) => [80, 106].map((x) => <Window key={`${x}-${y}`} x={x} y={y} fill="#12382F" />))}
      <rect x="150" y="44" width="96" height="156" fill="#2A6B59" />
      <rect className="k-glow" x="184" y="94" width="28" height="26" rx="4" fill="#3FE0AE" />
      {[56, 78, 100, 122, 144].map((y) =>
        [162, 190, 218].map((x) =>
          y === 100 && x !== 162 ? (
            <rect key={`lit-${x}`} className={`k-win ${x === 190 ? "k-win-1" : "k-win-2"}`} x={x} y={y} width="16" height="14" />
          ) : (
            <Window key={`${x}-${y}`} x={x} y={y} />
          )
        )
      )}
      <path d="M156 115 H240 M156 137 H240 M156 159 H240" stroke="#9FC4B6" strokeWidth="2" />
      <rect x="188" y="178" width="20" height="22" fill="#174539" />
      <g className="k-key">
        <circle cx="296" cy="150" r="14" fill="none" stroke="#3FE0AE" strokeWidth="6" />
        <path d="M310 150 H346 M334 150 V160 M343 150 V158" fill="none" stroke="#3FE0AE" strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function BondArt() {
  return (
    <svg {...svgProps}>
      <rect width="380" height="220" fill="#12382F" />
      <path d="M0 156 L60 132 L120 116 L200 122 L270 108 L330 126 L380 138 V220 H0 Z" fill="#174539" />
      <rect y="200" width="380" height="20" fill="#0E2E26" />
      <rect x="70" y="104" width="80" height="96" fill="#2A6B59" />
      <polygon points="62,106 110,64 158,106" fill="#3A8270" />
      <rect x="84" y="120" width="22" height="20" fill="#174539" />
      <rect x="116" y="160" width="20" height="40" fill="#174539" />
      <rect x="150" y="104" width="80" height="96" fill="#1D5C4B" />
      <polygon points="142,106 190,64 238,106" fill="#2A6B59" />
      <rect x="164" y="120" width="22" height="20" fill="#12382F" />
      <rect x="196" y="160" width="20" height="40" fill="#12382F" />
      <circle cx="300" cy="120" r="44" fill="none" stroke="#174539" strokeWidth="10" />
      <circle
        className="b-arc"
        cx="300"
        cy="120"
        r="44"
        fill="none"
        stroke="#3FE0AE"
        strokeWidth="10"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="100"
        transform="rotate(-90 300 120)"
      />
      <path className="b-home" d="M284 130 V116 L300 103 L316 116 V130 Z" fill="none" stroke="#E8F3EE" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}

export function OwnArt() {
  return (
    <svg {...svgProps}>
      <defs>
        <pattern id="facebrick" width="24" height="12" patternUnits="userSpaceOnUse">
          <rect width="24" height="12" fill="#B5643E" />
          <path d="M0 5.5 H24 M0 11.5 H24 M12 0 V5.5 M0.5 6 V12" stroke="#8E4A2C" strokeWidth="1" fill="none" />
        </pattern>
      </defs>
      <rect width="380" height="220" fill="#12382F" />
      <g className="o-sun">
        <circle cx="306" cy="62" r="22" fill="#F2C46B" />
      </g>
      <path d="M0 148 L70 112 L130 128 L210 98 L280 120 L340 106 L380 118 V220 H0 Z" fill="#174539" />
      <rect y="200" width="380" height="20" fill="#0E2E26" />
      <polygon points="76,100 180,54 284,100" fill="#7A3B24" />
      <rect x="90" y="98" width="180" height="90" fill="url(#facebrick)" />
      <rect x="108" y="114" width="40" height="32" fill="#9FC4B6" />
      <rect x="212" y="114" width="40" height="32" fill="#9FC4B6" />
      {/* Windows catch the sunrise */}
      <g className="o-glow">
        <rect x="108" y="114" width="40" height="32" fill="#F6E7C1" />
        <rect x="212" y="114" width="40" height="32" fill="#F6E7C1" />
      </g>
      <path d="M128 114 V146 M108 130 H148 M232 114 V146 M212 130 H252" stroke="#7A3B24" strokeWidth="3" />
      <rect x="166" y="128" width="28" height="60" fill="#0B2620" />
      <rect className="o-door" x="166" y="128" width="28" height="60" fill="#2A6B59" />
      <rect x="70" y="186" width="220" height="10" fill="#CFC6B6" />
      <rect x="160" y="196" width="40" height="6" fill="#B8AE9C" />
      <rect x="92" y="172" width="14" height="14" fill="#B5643E" />
      <circle cx="99" cy="166" r="9" fill="#3A8270" />
      <rect x="254" y="172" width="14" height="14" fill="#B5643E" />
      <circle cx="261" cy="166" r="9" fill="#3A8270" />
    </svg>
  );
}
