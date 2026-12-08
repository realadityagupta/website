"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { FormState } from "@/modules/courses/validation";

export function LessonForm({
  action,
  initial,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial: { title: string; slug: string; summary: string; content: string; isFreePreview: boolean };
}) {
  const [state, formAction] = useActionState(action, {});
  const e = state.errors ?? {};

  return (
    <form action={formAction} className="grid gap-5 md:grid-cols-2" noValidate>
      <Field label="Title" htmlFor="title" error={e.title}>
        <Input id="title" name="title" defaultValue={initial.title} required error={e.title} />
      </Field>
      <Field label="URL slug" htmlFor="slug" error={e.slug} hint="Unique within the course.">
        <Input id="slug" name="slug" defaultValue={initial.slug} error={e.slug} />
      </Field>
      <Field label="Summary" htmlFor="summary" error={e.summary} className="md:col-span-2">
        <Input id="summary" name="summary" defaultValue={initial.summary} maxLength={300} error={e.summary} />
      </Field>
      <Field
        label="Lesson notes"
        htmlFor="content"
        error={e.content}
        hint="Markdown. Fenced code blocks get syntax highlighting in the lesson player."
        className="md:col-span-2"
      >
        <Textarea
          id="content"
          name="content"
          rows={16}
          defaultValue={initial.content}
          spellCheck={false}
          className="font-mono text-caption"
          error={e.content}
        />
      </Field>
      <label className="flex items-start gap-3 md:col-span-2">
        <input
          type="checkbox"
          name="isFreePreview"
          defaultChecked={initial.isFreePreview}
          className="mt-0.5 size-4 accent-signal"
        />
        <span>
          <span className="block text-caption font-medium">Free preview</span>
          <span className="block text-micro text-muted-foreground">
            Anyone can watch this lesson without buying the course or signing in.
          </span>
        </span>
      </label>
      <div className="flex items-center gap-4 md:col-span-2">
        <SubmitButton>Save Lesson</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
