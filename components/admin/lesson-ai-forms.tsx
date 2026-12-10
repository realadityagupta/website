"use client";

import { useActionState, useEffect, useRef } from "react";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import type { FormState } from "@/modules/courses/validation";
import { TRANSCRIPT_FILE_MAX_BYTES } from "@/modules/ai/text";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/** Paste a transcript or upload .vtt/.srt/.txt captions. */
export function TranscriptForm({ action }: { action: Action }) {
  const [state, formAction] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <Field label="Upload captions or transcript" htmlFor="transcript-file" error={state.errors?.file} hint=".vtt, .srt or .txt, up to 900 KB. Timestamps are removed.">
        <input
          id="transcript-file"
          name="file"
          type="file"
          accept=".vtt,.srt,.txt,text/vtt,text/plain,application/x-subrip"
          className="block w-full text-caption text-muted-foreground file:mr-3 file:h-9 file:cursor-pointer file:rounded-full file:border file:border-input file:bg-transparent file:px-4 file:text-caption file:text-foreground"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Checked again on the server; this just saves a failed upload.
            if (file && file.size > TRANSCRIPT_FILE_MAX_BYTES) {
              event.target.value = "";
              alert("That file is too large (900 KB max).");
            }
          }}
        />
      </Field>
      <Field label="Or paste it" htmlFor="transcript-text" error={state.errors?.text}>
        <Textarea id="transcript-text" name="text" rows={5} placeholder="Paste the lesson transcript…" error={state.errors?.text} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton variant="outline" pendingLabel="Saving…">
          Save Transcript
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/** Generate or regenerate the cached summary. Can take a minute for long lessons. */
export function GenerateSummaryButton({ action, label }: { action: () => Promise<FormState>; label: string }) {
  const [state, formAction] = useActionState(async () => action(), {});
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-4">
      <SubmitButton pendingLabel="Generating… (up to a minute)">{label}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

/** Removes the transcript and summary, after a confirmation. */
export function ClearLessonAiButton({ action }: { action: () => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(async () => action(), {});
  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!confirm("Remove this lesson's transcript and summary? Learners will no longer see the summary.")) event.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <Button type="submit" variant="link" disabled={pending} className="text-caption text-muted-foreground">
        Remove Transcript and Summary
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
