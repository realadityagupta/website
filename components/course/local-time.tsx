"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * A time in the visitor's own timezone. The server doesn't know it, so the
 * server render shows `fallback` and the browser fills in the local time right
 * after hydration, without a hydration mismatch.
 */
export function LocalTime({
  iso,
  format,
  fallback = "",
  className,
}: {
  iso: string;
  format: "time" | "date" | "datetime";
  fallback?: string;
  className?: string;
}) {
  const text = useSyncExternalStore(
    noSubscribe,
    () => {
      const date = new Date(iso);
      const options: Intl.DateTimeFormatOptions =
        format === "time"
          ? { hour: "numeric", minute: "2-digit" }
          : format === "date"
            ? { month: "long", day: "numeric", year: "numeric" }
            : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
      return new Intl.DateTimeFormat(undefined, options).format(date);
    },
    () => fallback,
  );
  return (
    <time dateTime={iso} className={className}>
      {text}
    </time>
  );
}
