import { cn } from "@/lib/utils";

const silhouette = "M210 58 322 122 376 246 210 342 44 246 98 122Z";
const leftFace = "M98 122 210 186V342L44 246Z";
const rightFace = "M210 186 322 122 376 246 210 342Z";
const topFace = "M210 58 322 122 210 186 98 122Z";

const bubbles = [
  { cx: 112, cy: 236, r: 15 },
  { cx: 145, cy: 208, r: 7 },
  { cx: 280, cy: 278, r: 21 },
  { cx: 318, cy: 224, r: 9 },
  { cx: 252, cy: 228, r: 5 },
];

/** The hero's focal object: one translucent key, lit from the upper left. */
export function GlassKeycap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 420" aria-hidden="true" className={cn("overflow-visible", className)}>
      <defs>
        <linearGradient id="kc-top" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#e6fbf6" />
          <stop offset="0.55" stopColor="#8fe0d2" />
          <stop offset="1" stopColor="#3fa597" />
        </linearGradient>
        <radialGradient id="kc-dish" cx="0.5" cy="0.55" r="0.55">
          <stop offset="0" stopColor="#1e7c72" stopOpacity="0.72" />
          <stop offset="0.72" stopColor="#2c9486" stopOpacity="0.32" />
          <stop offset="1" stopColor="#2c9486" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="kc-left" x1="0.2" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#0f4d49" />
          <stop offset="0.6" stopColor="#1f8074" />
          <stop offset="1" stopColor="#7fe6d4" />
        </linearGradient>
        <linearGradient id="kc-right" x1="0.1" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#2a9184" />
          <stop offset="0.55" stopColor="#135a54" />
          <stop offset="1" stopColor="#2f9f91" />
        </linearGradient>
        <radialGradient id="kc-core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#c3f4f0" stopOpacity="0.75" />
          <stop offset="1" stopColor="#c3f4f0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="kc-bubble" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="0.55" stopColor="#bdf5ea" stopOpacity="0.08" />
          <stop offset="1" stopColor="#bdf5ea" stopOpacity="0.45" />
        </radialGradient>
        <filter id="kc-blur-lg" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="20" />
        </filter>
        <filter id="kc-blur-sm" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        <clipPath id="kc-clip">
          <path d={silhouette} />
        </clipPath>
      </defs>

      <ellipse cx="210" cy="372" rx="136" ry="26" fill="#02100f" opacity="0.5" filter="url(#kc-blur-lg)" />

      <g strokeLinejoin="round">
        <path d={leftFace} fill="url(#kc-left)" stroke="url(#kc-left)" strokeWidth="18" />
        <path d={rightFace} fill="url(#kc-right)" stroke="url(#kc-right)" strokeWidth="18" />
      </g>

      <g clipPath="url(#kc-clip)">
        <ellipse cx="210" cy="262" rx="104" ry="72" fill="url(#kc-core)" />
        {bubbles.map((b) => (
          <circle key={b.cx} {...b} fill="url(#kc-bubble)" stroke="#d7fff6" strokeOpacity="0.55" />
        ))}
      </g>

      <path
        d={topFace}
        fill="url(#kc-top)"
        stroke="url(#kc-top)"
        strokeWidth="18"
        strokeLinejoin="round"
      />
      <g transform="matrix(.866 .5 -.866 .5 210 122)">
        <rect x="-58" y="-58" width="116" height="116" rx="42" fill="url(#kc-dish)" />
      </g>
      {/* Foreshortened but not rotated: true isometric skew makes ">" read as a corner. */}
      <g
        transform="matrix(1 0 0 .6 210 122)"
        fill="none"
        stroke="#f3fffc"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M-40-26-12 0-40 26" />
        <path d="M2 28H38" />
      </g>

      <g fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#kc-blur-sm)">
        <path d="M90 126 210 195 330 126" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.5" />
        <path d="M210 195V350" stroke="#d8fff6" strokeOpacity="0.5" strokeWidth="2" />
        <path d="M38 250 210 350 382 250" stroke="#caffF2" strokeOpacity="0.9" strokeWidth="3" />
        <path d="M90 126 38 250" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" />
        <path d="M330 126 382 250" stroke="#d8fff6" strokeOpacity="0.3" strokeWidth="2" />
      </g>
    </svg>
  );
}
