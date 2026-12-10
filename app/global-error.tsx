"use client";

import * as Sentry from "@sentry/nextjs";
import { TriangleAlert } from "lucide-react";
import { useEffect } from "react";
import "./globals.css";

/**
 * Replaces the root layout when rendering crashes anywhere in the app, so it
 * brings its own <html> and <body>. Reports the error to Sentry, then offers a
 * retry, styled like the 404 page.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col">
        <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
          <main className="frame flex flex-1 flex-col items-center justify-center py-20 text-center">
            <p className="flex items-center gap-3 font-mono text-micro tracking-[0.18em] text-on-page-muted uppercase">
              <TriangleAlert aria-hidden="true" strokeWidth={2} className="size-3.5 text-signal" />
              Something Went Wrong
            </p>
            <h1 className="mt-5 text-display text-on-page">
              We Hit an <em className="font-accent text-on-page-accent">Error</em>
            </h1>
            <p className="mt-5 max-w-md text-lead text-on-page-muted">
              It&apos;s been reported, and we&apos;ll look into it. Try again, or head back home.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-caption font-medium text-primary-foreground hover:opacity-85"
              >
                Try Again
              </button>
              {/* A full page load, since the app's router may be what broke. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- deliberate hard navigation */}
              <a href="/" className="inline-flex h-11 items-center rounded-full border border-input px-5 text-caption font-medium hover:bg-glass-hover">
                Back to Home
              </a>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
