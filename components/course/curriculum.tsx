import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type CurriculumLesson = {
  key: string;
  title: string;
  summary?: string;
  durationSeconds: number | null;
  isFreePreview: boolean;
  /** Null when the lesson can't be opened by this viewer. */
  href: string | null;
  locked: boolean;
  completed: boolean;
  current?: boolean;
};

export type CurriculumSection = { key: string; title: string; lessons: CurriculumLesson[] };

/** 75 -> "1:15", 6600 -> "1:50:00". */
export function formatMinutes(seconds: number | null) {
  if (!seconds) return null;
  const total = Math.round(seconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  const [h, m, s] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

function StateIcon({ lesson }: { lesson: CurriculumLesson }) {
  if (lesson.completed) {
    return (
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-signal text-primary-foreground">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 fill-none stroke-current stroke-[2.5]">
          <path d="m3.5 8.5 3 3L12.5 5" />
        </svg>
        <span className="sr-only">Completed:</span>
      </span>
    );
  }
  if (lesson.locked) {
    return (
      <span className="shrink-0">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.5] text-muted-foreground">
          <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
        </svg>
        <span className="sr-only">Locked:</span>
      </span>
    );
  }
  return (
    <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border", lesson.current ? "border-signal text-signal" : "border-input text-muted-foreground")}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="ml-px size-2.5 fill-current">
        <path d="M5 3.5v9l7-4.5z" />
      </svg>
    </span>
  );
}

function LessonRow({ lesson, compact }: { lesson: CurriculumLesson; compact?: boolean }) {
  const body = (
    <>
      <StateIcon lesson={lesson} />
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", compact ? "text-caption" : "text-body", lesson.current && "font-medium")}>{lesson.title}</span>
        {!compact && lesson.summary && <span className="block truncate text-micro text-muted-foreground">{lesson.summary}</span>}
      </span>
      {lesson.isFreePreview && !compact && <Badge tone="signal">Preview</Badge>}
      {formatMinutes(lesson.durationSeconds) && (
        <span className="text-micro text-muted-foreground tabular-nums">{formatMinutes(lesson.durationSeconds)}</span>
      )}
    </>
  );
  const rowClass = cn(
    "flex items-center gap-3 border-b border-border last:border-b-0",
    compact ? "px-4 py-2.5" : "px-5 py-3",
    lesson.current && "bg-glass-hover",
  );
  return (
    <li>
      {lesson.href ? (
        <Link href={lesson.href} aria-current={lesson.current ? "page" : undefined} className={cn(rowClass, "transition-colors hover:bg-glass")}>
          {body}
        </Link>
      ) : (
        <div className={cn(rowClass, lesson.locked && "text-muted-foreground")}>{body}</div>
      )}
    </li>
  );
}

/** The course outline: an accordion on the course page, a compact list beside the player. */
export function Curriculum({ sections, compact = false }: { sections: CurriculumSection[]; compact?: boolean }) {
  const openIndex = Math.max(
    0,
    sections.findIndex((section) => section.lessons.some((lesson) => lesson.current || !lesson.completed)),
  );
  return (
    <div className={cn(compact ? "divide-y divide-border" : "space-y-3")}>
      {sections.map((section, index) => {
        const done = section.lessons.filter((lesson) => lesson.completed).length;
        return (
          <details
            key={section.key}
            open={compact || index === openIndex}
            className={cn("group", !compact && "overflow-hidden rounded-2xl border border-border bg-card shadow-(--shadow-card) transition-[border-color] duration-300 hover:border-line open:border-line")}
          >
            <summary className={cn("flex list-none items-center gap-3 [&::-webkit-details-marker]:hidden", compact ? "px-4 py-3" : "px-5 py-4")}>
              <span className="font-mono text-micro text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
              <span className={cn("flex-1", compact ? "text-caption font-medium" : "text-lead tracking-tight")}>{section.title}</span>
              <span className="text-micro text-muted-foreground tabular-nums">
                {done > 0 ? `${done}/${section.lessons.length}` : `${section.lessons.length} ${section.lessons.length === 1 ? "lesson" : "lessons"}`}
              </span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 stroke-current stroke-[1.5] transition-transform group-open:rotate-45">
                <path d="M8 2v12M2 8h12" />
              </svg>
            </summary>
            {section.lessons.length > 0 ? (
              <ol className="border-t border-border">
                {section.lessons.map((lesson) => (
                  <LessonRow key={lesson.key} lesson={lesson} compact={compact} />
                ))}
              </ol>
            ) : (
              <p className="border-t border-border px-5 py-3 text-caption text-muted-foreground">Lessons coming soon.</p>
            )}
          </details>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-signal transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
