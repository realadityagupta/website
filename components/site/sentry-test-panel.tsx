"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Two buttons that fail on purpose: one in the browser, one on the server. */
export function SentryTestPanel() {
  const [server, setServer] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function triggerServerError() {
    setServer("sending");
    try {
      const response = await fetch("/api/sentry-test", { cache: "no-store" });
      // The route throws, so a 500 means the error happened and was reported.
      setServer(response.status === 500 ? "sent" : "failed");
    } catch {
      setServer("failed");
    }
  }

  return (
    <div className="mt-10 grid max-w-3xl gap-6 sm:grid-cols-2">
      <div className="rounded-[10px] border border-border p-6">
        <h2 className="text-heading">Browser Error</h2>
        <p className="mt-2 text-body text-muted-foreground">Throws in this page&apos;s click handler, the way a bug in a component would.</p>
        <Button
          className="mt-6"
          onClick={() => {
            throw new Error(`Sentry test error (browser) ${Date.now()}`);
          }}
        >
          Throw Browser Error
        </Button>
      </div>
      <div className="rounded-[10px] border border-border p-6">
        <h2 className="text-heading">Server Error</h2>
        <p className="mt-2 text-body text-muted-foreground">Calls /api/sentry-test, which throws inside a route handler.</p>
        <Button className="mt-6" variant="outline" onClick={triggerServerError} disabled={server === "sending"}>
          {server === "sending" ? "Sending…" : "Throw Server Error"}
        </Button>
        <p role="status" className="mt-3 min-h-5 text-caption text-muted-foreground">
          {server === "sent" && "Server error thrown. Check Sentry in a few seconds."}
          {server === "failed" && "That didn't reach the test route. Are you signed in as an admin?"}
        </p>
      </div>
    </div>
  );
}
