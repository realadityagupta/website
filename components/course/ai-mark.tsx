import { cn } from "@/lib/utils";

/**
 * The AI assistant's mark: the design system's glowing Node (components/ui/hud.tsx),
 * so the assistant reads as part of the site, not a bolted-on widget. Its ring
 * pulses slowly at rest and quickly while thinking. Decorative.
 */
export function AiMark({ thinking = false, size = "md", className }: { thinking?: boolean; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full border border-line",
        size === "sm" ? "size-5" : "size-7",
        className,
      )}
    >
      <span className={cn("absolute inset-0 rounded-full border border-line", thinking ? "animate-node-think" : "animate-node-pulse")} />
      <span
        className={cn(
          "rounded-full bg-foreground shadow-[0_0_14px_3px_var(--node-glow)] transition-transform duration-300",
          size === "sm" ? "size-2" : "size-2.5",
          thinking && "scale-110",
        )}
      />
    </span>
  );
}
