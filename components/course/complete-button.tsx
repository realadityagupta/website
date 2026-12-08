"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { setLessonCompletion } from "@/modules/learning/actions";

export function CompleteButton({ lessonId, completed, signedIn }: { lessonId: string; completed: boolean; signedIn: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(completed);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!signedIn) {
    return (
      <ButtonLink href="/auth/sign-in" variant="outline">
        Sign In to Track Progress
      </ButtonLink>
    );
  }

  const toggle = () =>
    startTransition(async () => {
      setError(null);
      setOptimistic(!optimistic);
      const result = await setLessonCompletion(lessonId, !optimistic);
      if (!result.ok) setError(result.error ?? "Couldn't update progress.");
    });

  return (
    <div className="flex items-center gap-3">
      <Button variant={optimistic ? "outline" : "primary"} onClick={toggle} disabled={pending} aria-pressed={optimistic}>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2">
          <path d="m3 8.5 3.2 3L13 4.5" />
        </svg>
        {optimistic ? "Completed" : "Mark as Complete"}
      </Button>
      {error && (
        <p role="alert" className="text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
