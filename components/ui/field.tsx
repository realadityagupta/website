import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const controlClasses =
  "w-full rounded-[10px] border border-input bg-background/60 px-4 text-body text-foreground transition-colors duration-200 placeholder:text-muted-foreground hover:border-line focus:border-ring aria-invalid:border-destructive disabled:opacity-60";

/** Label, control, then either the error or a hint. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2 block text-caption font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-micro text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-micro text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

type ErrorProps = { error?: string };

const describe = (id: string | undefined, error?: string) =>
  error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};

export function Input({ className, error, ...props }: ComponentProps<"input"> & ErrorProps) {
  return <input className={cn(controlClasses, "h-11", className)} {...describe(props.id, error)} {...props} />;
}

export function Textarea({ className, error, ...props }: ComponentProps<"textarea"> & ErrorProps) {
  return (
    <textarea className={cn(controlClasses, "py-3 leading-relaxed", className)} {...describe(props.id, error)} {...props} />
  );
}

export function Select({ className, error, ...props }: ComponentProps<"select"> & ErrorProps) {
  return <select className={cn(controlClasses, "h-11 pr-10", className)} {...describe(props.id, error)} {...props} />;
}

/** A rounded surface for grouping a form or a list. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-table border border-border bg-card/75 p-5 backdrop-blur-md md:p-6", className)}
      {...props}
    />
  );
}
