import { Node } from "@/components/ui/hud";
import { cn } from "@/lib/utils";

/**
 * A planet rising from the bottom of the page, with a lit rim and a Node at
 * its peak. Place it in the `overflow-clip` page wrapper, which hides the
 * rest of the disc, and set its top offset with className.
 */
export function Eclipse({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute left-1/2 -z-10 aspect-square w-[max(135vw,64rem)] -translate-x-1/2",
        className,
      )}
    >
      <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_270deg,transparent_8deg,var(--eclipse-rim)_90deg,transparent_172deg,transparent_360deg)] blur-[36px]" />
      <div className="absolute inset-0 translate-y-[5px] rounded-full bg-(--eclipse-core)" />
      <Node className="absolute top-0 left-1/2 -translate-1/2" />
    </div>
  );
}
