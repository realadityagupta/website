"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/modules/courses/validation";

export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  variant = "primary",
  size = "md",
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "outline" | "glass";
  size?: "sm" | "md" | "lg";
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size={size} disabled={pending}>
      {pending ? pendingLabel : children}
    </Button>
  );
}

/** The result line under a form: success is announced politely, errors as alerts. */
export function FormMessage({ state }: { state: FormState }) {
  if (state.ok && state.message) {
    return (
      <p role="status" className="min-w-0 break-words text-caption text-signal">
        {state.message}
      </p>
    );
  }
  if (!state.ok && state.message) {
    return (
      <p role="alert" className="min-w-0 break-words text-caption text-destructive">
        {state.message}
      </p>
    );
  }
  return null;
}
