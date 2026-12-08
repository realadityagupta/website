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

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & Style) {
  return (
    <Link
      className={cn(buttonClasses({ variant, size }), className)}
      {...props}
    />
  );
}
