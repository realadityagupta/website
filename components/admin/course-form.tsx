"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { LEVELS, levelLabels, type FormState } from "@/modules/courses/validation";

type CourseValues = {
  title: string;
  slug: string;
  outcome: string;
  description: string;
  topic: string;
  level: (typeof LEVELS)[number];
  priceCents: number;
};

const empty: CourseValues = {
  title: "",
  slug: "",
  outcome: "",
  description: "",
  topic: "",
  level: "BEGINNER",
  priceCents: 2500,
};

export function CourseForm({
  action,
  initial = empty,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  initial?: CourseValues;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const e = state.errors ?? {};

  return (
    <form action={formAction} className="grid gap-5 md:grid-cols-2" noValidate>
      <Field label="Title" htmlFor="title" error={e.title} className="md:col-span-2">
        <Input id="title" name="title" defaultValue={initial.title} required maxLength={120} error={e.title} />
      </Field>
      <Field
        label="Outcome"
        htmlFor="outcome"
        error={e.outcome}
        hint="One sentence on what students can do afterwards. Shown on course cards."
        className="md:col-span-2"
      >
        <Input id="outcome" name="outcome" defaultValue={initial.outcome} maxLength={200} error={e.outcome} />
      </Field>
      <Field label="URL slug" htmlFor="slug" error={e.slug} hint="Leave blank to generate it from the title.">
        <Input id="slug" name="slug" defaultValue={initial.slug} placeholder="systems-programming-in-rust" error={e.slug} />
      </Field>
      <Field label="Topic" htmlFor="topic" error={e.topic} hint="Used for catalog filters, e.g. Systems.">
        <Input id="topic" name="topic" defaultValue={initial.topic} maxLength={40} error={e.topic} />
      </Field>
      <Field label="Level" htmlFor="level" error={e.level}>
        <Select id="level" name="level" defaultValue={initial.level} error={e.level}>
          {LEVELS.map((level) => (
            <option key={level} value={level}>
              {levelLabels[level]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Price (USD)" htmlFor="price" error={e.price} hint="0 makes the course free.">
        <Input
          id="price"
          name="price"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          defaultValue={(initial.priceCents / 100).toString()}
          error={e.price}
        />
      </Field>
      <Field label="Description" htmlFor="description" error={e.description} className="md:col-span-2">
        <Textarea id="description" name="description" rows={6} defaultValue={initial.description} error={e.description} />
      </Field>
      <div className="flex items-center gap-4 md:col-span-2">
        <SubmitButton>{submitLabel}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
