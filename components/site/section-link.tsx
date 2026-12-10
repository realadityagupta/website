"use client";

import { useState } from "react";

/** Copies a link to this section (shown when its heading is hovered or focused). */
export function SectionLink({ id, title }: { id: string; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = `${window.location.origin}${window.location.pathname}#${id}`;
        try {
          await navigator.clipboard.writeText(url);
          window.history.replaceState(null, "", `#${id}`);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          window.location.hash = id;
        }
      }}
      aria-label={`Copy link to “${title}”`}
      className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-micro text-muted-foreground opacity-0 transition-opacity group-hover/section:opacity-100 hover:text-foreground focus-visible:opacity-100"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.4]">
        {copied ? <path d="m3.5 8.5 3 3 6-7" /> : <path d="M6.5 9.5a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.6.6M9.5 6.5a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.6-.6" />}
      </svg>
      <span aria-live="polite">{copied ? "Copied" : "Link"}</span>
    </button>
  );
}
