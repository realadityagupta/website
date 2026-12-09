"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { Field, Input } from "@/components/ui/field";
import type { FormState } from "@/modules/courses/validation";

export function PlanForm({
  action,
  priceCents,
  suffix,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  priceCents: number;
  suffix: string;
}) {
  const [state, formAction] = useActionState(action, {});
  const error = state.errors?.price;
  return (
    <form action={formAction} className="space-y-4" noValidate>
      <Field label={`Price (USD, ${suffix})`} htmlFor="price" error={error} hint="New buyers pay the new price. Existing subscribers keep theirs.">
        <Input id="price" name="price" type="number" min={1} step="0.01" inputMode="decimal" defaultValue={(priceCents / 100).toString()} error={error} />
      </Field>
      <div className="flex items-center gap-4">
        <SubmitButton>Save and Sync</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
