import Link from "next/link";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={cn("size-[1.15em]", className)}
    >
      <circle cx="12" cy="12" r="10.25" />
      <ellipse cx="12" cy="12" rx="4.75" ry="10.25" />
      <path d="M12 1.75v20.5M2 9h20M2 15h20" />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2 font-medium tracking-[-0.02em]",
        className,
      )}
    >
      <BrandMark />
      {site.name}
    </Link>
  );
}
