"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { SubmitButton } from "@/components/admin/form-bits";
import { Badge } from "@/components/ui/badge";
import { Card, Input } from "@/components/ui/field";
import {
  createLesson,
  createSection,
  deleteSection,
  moveLesson,
  moveSection,
  renameSection,
} from "@/modules/courses/actions";
import type { FormState } from "@/modules/courses/validation";
import { cn } from "@/lib/utils";

type LessonRow = { id: string; title: string; isFreePreview: boolean; hasVideo: boolean; durationSeconds: number | null };
type SectionRow = { id: string; title: string; lessons: LessonRow[] };

const minutes = (seconds: number | null) => (seconds ? `${Math.max(1, Math.round(seconds / 60))} min` : null);

function IconButton({
  label,
  onClick,
  disabled,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-glass-hover hover:text-foreground disabled:opacity-30",
        className,
      )}
    >
      {children}
    </button>
  );
}

const Arrow = ({ up }: { up?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3.5 fill-none stroke-current stroke-[1.5]", !up && "rotate-180")}>
    <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
  </svg>
);

/** A one-field form: "Add section", "Add lesson", "Rename". */
function InlineForm({
  action,
  name = "title",
  placeholder,
  submitLabel,
  defaultValue,
  onDone,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  name?: string;
  placeholder: string;
  submitLabel: string;
  defaultValue?: string;
  onDone?: () => void;
}) {
  const [state, formAction] = useActionState(async (prev: FormState, formData: FormData) => {
    const next = await action(prev, formData);
    if (next.ok) onDone?.();
    return next;
  }, {});
  return (
    <form action={formAction} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="flex-1">
        <Input
          id={undefined}
          name={name}
          aria-label={placeholder}
          placeholder={placeholder}
          defaultValue={defaultValue}
          className="h-10"
          error={state.errors?.[name]}
        />
        {state.errors?.[name] && <p role="alert" className="mt-1.5 text-micro text-destructive">{state.errors[name]}</p>}
      </div>
      <SubmitButton size="sm" variant="outline" pendingLabel="Adding…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}

function Section({
  courseId,
  section,
  index,
  total,
}: {
  courseId: string;
  section: SectionRow;
  index: number;
  total: number;
}) {
  const [renaming, setRenaming] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () => {
    const lessons = section.lessons.length;
    const warning = lessons
      ? `Delete "${section.title}" and its ${lessons} lesson${lessons === 1 ? "" : "s"}? This can't be undone.`
      : `Delete "${section.title}"?`;
    if (confirm(warning)) startTransition(() => deleteSection(section.id));
  };

  return (
    <Card className={cn("p-0 md:p-0", pending && "opacity-60")}>
      <div className="flex items-center gap-3 border-b border-border px-5 py-4">
        <span className="font-mono text-micro text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
        {renaming ? (
          <div className="flex-1">
            <InlineForm
              action={renameSection.bind(null, section.id)}
              placeholder="Section title"
              submitLabel="Save"
              defaultValue={section.title}
              onDone={() => setRenaming(false)}
            />
          </div>
        ) : (
          <h3 className="flex-1 truncate text-lead tracking-tight">{section.title}</h3>
        )}
        <div className="flex items-center">
          <IconButton label="Move section up" disabled={index === 0 || pending} onClick={() => startTransition(() => moveSection(section.id, "up"))}>
            <Arrow up />
          </IconButton>
          <IconButton label="Move section down" disabled={index === total - 1 || pending} onClick={() => startTransition(() => moveSection(section.id, "down"))}>
            <Arrow />
          </IconButton>
          <IconButton label={renaming ? "Cancel rename" : "Rename section"} onClick={() => setRenaming((r) => !r)}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.5]">
              <path d="m10.5 2.5 3 3L6 13H3v-3z" />
            </svg>
          </IconButton>
          <IconButton label="Delete section" onClick={remove} disabled={pending} className="hover:text-destructive">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.5]">
              <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 9h6l.5-9" />
            </svg>
          </IconButton>
        </div>
      </div>

      <ol>
        {section.lessons.map((lesson, i) => (
          <LessonItem key={lesson.id} courseId={courseId} lesson={lesson} first={i === 0} last={i === section.lessons.length - 1} />
        ))}
      </ol>
      {section.lessons.length === 0 && (
        <p className="px-5 pt-4 text-caption text-muted-foreground">No lessons yet.</p>
      )}
      <div className="px-5 py-4">
        <InlineForm action={createLesson.bind(null, section.id)} placeholder="New lesson title" submitLabel="Add Lesson" />
      </div>
    </Card>
  );
}

function LessonItem({
  courseId,
  lesson,
  first,
  last,
}: {
  courseId: string;
  lesson: LessonRow;
  first: boolean;
  last: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <li className={cn("flex items-center gap-3 border-b border-border px-5 py-3", pending && "opacity-60")}>
      <Link href={`/admin/courses/${courseId}/lessons/${lesson.id}`} className="min-w-0 flex-1 truncate text-body hover:underline">
        {lesson.title}
      </Link>
      <div className="hidden items-center gap-1.5 sm:flex">
        {lesson.isFreePreview && <Badge tone="signal">Preview</Badge>}
        <Badge tone={lesson.hasVideo ? "muted" : "outline"}>{lesson.hasVideo ? minutes(lesson.durationSeconds) ?? "Video" : "No video"}</Badge>
      </div>
      <IconButton label={`Move "${lesson.title}" up`} disabled={first || pending} onClick={() => startTransition(() => moveLesson(lesson.id, "up"))}>
        <Arrow up />
      </IconButton>
      <IconButton label={`Move "${lesson.title}" down`} disabled={last || pending} onClick={() => startTransition(() => moveLesson(lesson.id, "down"))}>
        <Arrow />
      </IconButton>
    </li>
  );
}

export function CurriculumEditor({ courseId, sections }: { courseId: string; sections: SectionRow[] }) {
  return (
    <div className="space-y-4">
      {sections.map((section, index) => (
        <Section key={section.id} courseId={courseId} section={section} index={index} total={sections.length} />
      ))}
      <Card>
        <h3 className="mb-3 text-caption font-medium">{sections.length ? "Add another section" : "Start with a section"}</h3>
        <InlineForm action={createSection.bind(null, courseId)} placeholder="Section title, e.g. Getting Started" submitLabel="Add Section" />
      </Card>
    </div>
  );
}
