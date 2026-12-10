import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-primary-foreground hover:opacity-85",
  glass: "glass text-foreground hover:bg-glass-hover",
  outline: "border border-input text-foreground hover:bg-glass-hover",
  link: "text-foreground underline decoration-line underline-offset-4 hover:decoration-foreground",
};

const sizes = {
  sm: "h-9 px-4",
  md: "h-11 px-5",
  lg: "h-12 px-7",
};

type Style = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

function buttonClasses({ variant = "primary", size = "md" }: Style) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full text-caption font-medium whitespace-nowrap transition duration-200 ease-soft disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    variant !== "link" && sizes[size],
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & Style) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size }), className)}
      {...props}
    />
  );
}

/**
 * Route Handlers that redirect off-site (/checkout goes to Polar, /api/billing
 * to the billing portal) need a full page load: a client-side <Link> fetches
 * them in the background and fails with "Failed to fetch". Same for in-page
 * hashes, which the browser scrolls to on its own, and mailto: links.
 */
const NATIVE_HREF = /^(#|mailto:|\/(checkout|api)(\/|\?|#|$))/;

export function ButtonLink({
  variant,
  size,
  className,
  href,
  prefetch,
  replace,
  scroll,
  ...props
}: ComponentProps<typeof Link> & Style) {
  const classes = cn(buttonClasses({ variant, size }), className);
  if (typeof href === "string" && NATIVE_HREF.test(href)) {
    return <a href={href} className={classes} {...(props as ComponentProps<"a">)} />;
  }
  return <Link href={href} prefetch={prefetch} replace={replace} scroll={scroll} className={classes} {...props} />;
}
