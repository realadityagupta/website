"use client";

import * as Sentry from "@sentry/nextjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  /** Where the report came from, e.g. "contact" or "lesson". Becomes a tag in Sentry. */
  source: string;
  /** Extra tags, e.g. { lesson: "intro" }, so you can find related reports. */
  tags?: Record<string, string>;
  variant?: "primary" | "outline" | "link" | "glass";
  className?: string;
  children?: ReactNode;
};

/**
 * Opens Sentry's feedback form. Each report arrives in Sentry under User
 * Feedback with the visitor's recent replay, errors and browser attached, so
 * support never has to ask for screenshots. Without Sentry (no DSN), it falls
 * back to the contact page.
 */
export function ReportProblemButton({ source, tags, variant = "outline", className, children = "Report a Problem" }: Props) {
  const router = useRouter();
  const ref = useRef<HTMLButtonElement>(null);
  const attached = useRef(false);
  // Depend on the tag values, not the object, so an inline {{...}} doesn't re-attach every render.
  const tagKey = JSON.stringify(tags ?? {});

  useEffect(() => {
    // Only in the browser, after hydration, as Sentry's docs require.
    const feedback = Sentry.getFeedback();
    if (!feedback || !ref.current) return;
    attached.current = true;
    const detach = feedback.attachTo(ref.current, {
      formTitle: "Report a Problem",
      messageLabel: "What happened?",
      messagePlaceholder: "What were you doing, and what did you expect to happen?",
      submitButtonLabel: "Send Report",
      successMessageText: "Thanks. We've got it and will look into it.",
      tags: { source, ...(JSON.parse(tagKey) as Record<string, string>) },
    });
    return () => {
      attached.current = false;
      detach();
    };
  }, [source, tagKey]);

  return (
    <Button
      ref={ref}
      variant={variant}
      className={className}
      onClick={() => {
        if (!attached.current) router.push("/contact");
      }}
    >
      {children}
    </Button>
  );
}
