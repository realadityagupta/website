import Link from "next/link";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/* The emblem's ring: one letter every 45°, reading clockwise from 9 o'clock. */
const RING = ["N", "M", "E", "R", "I", "D", "I", "A"] as const;

/**
 * The Meridian emblem: an outer ring carrying the name, an inner ring and a
 * globe. Drawn in currentColor so it follows the theme. The rings and the name
 * revolve around the globe, which stays put while its meridians turn. Each ring
 * carries a short bright arc so its turning shows. Motion lives in globals.css
 * (.brand-mark) and stops for reduced motion.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={cn("brand-mark shrink-0", className ?? "size-[2.4em]")}
    >
      <g className="brand-mark-orbit">
        <circle className="brand-mark-outer" cx="50" cy="50" r="48" strokeWidth="2" pathLength="1" />
        <circle className="brand-mark-trail" cx="50" cy="50" r="48" strokeWidth="3.5" pathLength="1" />
        <g fill="currentColor" stroke="none">
          {RING.map((letter, i) => (
            <text
              key={i}
              x="50"
              y="21.2"
              transform={`rotate(${i * 45 - 90} 50 50)`}
              textAnchor="middle"
              fontSize="20"
              fontWeight="700"
              fontFamily="inherit"
            >
              {letter}
            </text>
          ))}
        </g>
      </g>
      <g className="brand-mark-inner">
        <circle cx="50" cy="50" r="24" strokeWidth="2" />
        <circle className="brand-mark-trail" cx="50" cy="50" r="24" strokeWidth="3.5" pathLength="1" />
      </g>
      <g strokeWidth="1.6">
        <circle cx="50" cy="50" r="17" />
        <path d="M33 50h34M35.6 41Q50 47 64.4 41M35.6 59Q50 53 64.4 59" />
        <ellipse className="brand-mark-meridian" cx="50" cy="50" rx="17" ry="17" />
        <ellipse className="brand-mark-meridian" cx="50" cy="50" rx="17" ry="17" />
        <ellipse className="brand-mark-meridian" cx="50" cy="50" rx="17" ry="17" />
      </g>
    </svg>
  );
}

export function Brand({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "group/brand inline-flex items-center gap-2.5 font-medium tracking-[-0.02em]",
        className,
      )}
    >
      <BrandMark className={markClassName} />
      {site.name}
    </Link>
  );
}
