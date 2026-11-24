import { cn } from "@/lib/utils";

const streaks = [
  { x: 82, h: 46, w: 3 },
  { x: 96, h: 74, w: 6 },
  { x: 112, h: 58, w: 3 },
  { x: 126, h: 88, w: 8 },
  { x: 144, h: 62, w: 4 },
  { x: 158, h: 40, w: 3 },
];

/** The pricing section's focal object: a glass coin falling through light. */
export function GlassCoin({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative", className)}>
      <svg viewBox="0 0 240 230" className="w-full overflow-visible">
        <defs>
          <linearGradient id="gc-streak" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#82d9ce" stopOpacity="0" />
            <stop offset="1" stopColor="#82d9ce" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="gc-edge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2f9f91" />
            <stop offset="1" stopColor="#0d3a37" />
          </linearGradient>
          <radialGradient id="gc-face" cx="0.3" cy="0.22" r="1">
            <stop offset="0" stopColor="#e6fbf6" />
            <stop offset="0.42" stopColor="#6fc9ba" />
            <stop offset="1" stopColor="#14514c" />
          </radialGradient>
          <radialGradient id="gc-dish" cx="0.34" cy="0.28" r="0.95">
            <stop offset="0" stopColor="#5cbfb0" />
            <stop offset="1" stopColor="#123f3b" />
          </radialGradient>
          <radialGradient id="gc-glow">
            <stop offset="0" stopColor="#82d9ce" stopOpacity="0.6" />
            <stop offset="1" stopColor="#82d9ce" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="120" cy="150" rx="115" ry="80" fill="url(#gc-glow)" />

        {streaks.map((streak) => (
          <rect
            key={streak.x}
            x={streak.x}
            y={70 - streak.h}
            width={streak.w}
            height={streak.h}
            rx={streak.w / 2}
            fill="url(#gc-streak)"
          />
        ))}

        <g className="origin-center animate-float">
          <g transform="rotate(-20 120 122)">
            <ellipse cx="126" cy="134" rx="66" ry="62" fill="url(#gc-edge)" />
            <ellipse cx="120" cy="122" rx="66" ry="62" fill="url(#gc-face)" />
            <ellipse cx="120" cy="122" rx="65" ry="61" fill="none" stroke="#f3fffc" strokeOpacity="0.65" />
            <ellipse cx="120" cy="122" rx="50" ry="46" fill="url(#gc-dish)" />
            <ellipse cx="120" cy="122" rx="50" ry="46" fill="none" stroke="#d7fff6" strokeOpacity="0.45" />
            <text
              x="120"
              y="146"
              textAnchor="middle"
              fontSize="72"
              fill="#f3fffc"
              className="font-accent italic"
            >
              $
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
