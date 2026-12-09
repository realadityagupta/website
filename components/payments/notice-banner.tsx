"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Shows a one-off ?notice= message (e.g. "You already own this course" from
 * the checkout route), then removes it from the address bar.
 */
export function NoticeBanner() {
  const searchParams = useSearchParams();
  const notice = searchParams.get("notice");
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url);
  }, [notice]);

  if (!notice || dismissed === notice) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="flex max-w-lg items-center gap-4 rounded-full border border-input bg-popover/95 py-2.5 pr-2.5 pl-5 text-caption text-popover-foreground shadow-lg backdrop-blur-xl">
        <span>{notice.slice(0, 200)}</span>
        <button
          type="button"
          onClick={() => setDismissed(notice)}
          aria-label="Dismiss"
          className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-muted"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 stroke-current stroke-2">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
    </div>
  );
}
