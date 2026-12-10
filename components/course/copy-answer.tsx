"use client";

import { useState } from "react";

/** A quiet "Copy" for an AI answer's Markdown. */
export function CopyAnswer({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // Clipboard blocked: nothing to do; the text is still selectable.
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-micro text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      aria-live="polite"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.4]">
        {copied ? <path d="m3.5 8.5 3 3 6-7" /> : <path d="M5.5 5.5V3.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M3.5 5.5h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z" />}
      </svg>
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
