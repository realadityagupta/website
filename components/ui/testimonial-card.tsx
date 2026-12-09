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

/** A glass review card: the quote, then who said it. */
export function TestimonialCard({
  quote,
  name,
  role,
  avatar,
  className,
}: {
  quote: string;
  name: string;
  role: string;
  avatar: string;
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
        <Avatar src={avatar} name={name} />
        <span className="min-w-0">
          <span className="block text-caption font-medium">{name}</span>
          <span className="block text-micro text-muted-foreground">{role}</span>
        </span>
      </figcaption>
    </figure>
  );
}
