import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A pale tinted image plate with a two-part caption underneath. */
export function Plate({
  children,
  captionLeft,
  captionRight,
  className,
}: {
  children: ReactNode;
  captionLeft: string;
  captionRight?: string;
  className?: string;
}) {
  return (
    <figure className={className}>
      <div
        className={cn(
          "bg-mint-100 text-mint-700 [&>svg]:size-full",
          "overflow-hidden rounded-frame",
        )}
      >
        {children}
      </div>
      <figcaption className="mt-2 flex justify-between gap-4 text-micro">
        <span>{captionLeft}</span>
        {captionRight && <span>{captionRight}</span>}
      </figcaption>
    </figure>
  );
}
