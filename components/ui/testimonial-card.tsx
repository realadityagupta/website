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
        "rounded-[10px] border border-border bg-card/75 p-5 backdrop-blur-md transition-colors duration-300 ease-soft hover:border-line hover:bg-card/90",
        className,
      )}
    >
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
