import Image from "next/image";
import { cn } from "@/lib/utils";

export function Avatar({
  src,
  name,
  size = 40,
  className,
}: {
  src: string;
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={name}
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full bg-mint-100", className)}
    />
  );
}

// Mint shades for initials, light to dark; a name always maps to the same one.
const initialTones = [
  "bg-mint-100 text-mint-900",
  "bg-mint-200 text-mint-900",
  "bg-mint-300 text-mint-950",
  "bg-mint-700 text-mint-50",
  "bg-mint-800 text-mint-100",
];

/** "Priya Raman" -> "PR", "Liam" -> "L": first and last initials. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** A round badge with someone's initials, for people without a photo (reviews). */
export function InitialsAvatar({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  const tone = initialTones[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % initialTones.length];
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.32) }}
      className={cn("grid shrink-0 place-items-center rounded-full font-medium tracking-[0.02em] select-none", tone, className)}
    >
      {initialsOf(name)}
    </span>
  );
}

/** A glass review card: the quote, then who said it. */
export function TestimonialCard({
  quote,
  name,
  role,
  className,
}: {
  quote: string;
  name: string;
  role: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "surface-card rounded-2xl p-6 hover:border-line",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="mb-3 size-6 fill-signal/70">
        <path d="M10 7H6.5A2.5 2.5 0 0 0 4 9.5V13h4v4H4M20 7h-3.5A2.5 2.5 0 0 0 14 9.5V13h4v4h-4" />
      </svg>
      <blockquote className="text-body">{quote}</blockquote>
      <figcaption className="mt-5 flex items-center gap-3">
        <InitialsAvatar name={name} />
        <span className="min-w-0">
          <span className="block text-caption font-medium">{name}</span>
          <span className="block text-micro text-muted-foreground">{role}</span>
        </span>
      </figcaption>
    </figure>
  );
}
