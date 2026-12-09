"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { deleteCourse, setCourseStatus, syncCourseWithPolar } from "@/modules/courses/actions";
import { statusLabels, type CourseStatus } from "@/modules/courses/validation";

export function StatusPanel({
  courseId,
  status,
  everPublished,
  checklist,
  polar,
}: {
  courseId: string;
  status: CourseStatus;
  everPublished: boolean;
  checklist: { label: string; done: boolean }[];
  /** Polar product sync for this course. */
  polar: { status: "PENDING" | "SYNCED" | "FAILED" | "NOT_REQUIRED"; error: string | null };
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const run = (task: () => Promise<{ ok?: boolean; message?: string }>) =>
    startTransition(async () => {
      setMessage(null);
      const result = await task();
      if (!result.ok && result.message) setMessage(result.message);
    });

  const publish = () => run(() => setCourseStatus(courseId, "PUBLISHED"));
  const archive = () => {
    if (confirm("Archive this course? It leaves the catalog, but people who bought it keep access.")) {
      run(() => setCourseStatus(courseId, "ARCHIVED"));
    }
  };
  const remove = () => {
    if (confirm("Delete this course and all its sections and lessons? This can't be undone.")) {
      run(() => deleteCourse(courseId));
    }
  };

  return (
    <Card>
      <div className="flex items-center justify-between">
        <h2 className="text-caption font-medium">Status</h2>
        <Badge tone={status === "PUBLISHED" ? "signal" : status === "ARCHIVED" ? "outline" : "muted"}>
          {statusLabels[status]}
        </Badge>
      </div>

      {status === "DRAFT" && (
        <ul className="mt-5 space-y-2.5 text-caption">
          {checklist.map((item) => (
            <li key={item.label} className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`grid size-4 place-items-center rounded-full border ${item.done ? "border-signal bg-signal/15 text-signal" : "border-input"}`}
              >
                {item.done && "✓"}
              </span>
              <span className={item.done ? "" : "text-muted-foreground"}>
                {item.label}
                <span className="sr-only">{item.done ? " (done)" : " (to do)"}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 space-y-2.5">
        {status === "DRAFT" && (
          <Button className="w-full" onClick={publish} disabled={pending}>
            {pending ? "Working…" : "Publish Course"}
          </Button>
        )}
        {status === "PUBLISHED" && (
          <Button variant="outline" className="w-full" onClick={archive} disabled={pending}>
            Archive Course
          </Button>
        )}
        {status === "ARCHIVED" && (
          <Button className="w-full" onClick={publish} disabled={pending}>
            Publish Again
          </Button>
        )}
        {!everPublished && (
          <Button
            variant="link"
            className="w-full justify-center text-destructive decoration-destructive/40"
            onClick={remove}
            disabled={pending}
          >
            Delete course
          </Button>
        )}
      </div>

      {message && (
        <p role="alert" className="mt-4 text-caption text-destructive">
          {message}
        </p>
      )}
      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-caption font-medium">Polar</p>
          <Badge tone={polar.status === "SYNCED" ? "signal" : polar.status === "FAILED" ? "outline" : "muted"}>
            {polar.status === "NOT_REQUIRED" ? "Free course" : polar.status === "SYNCED" ? "Synced" : polar.status === "FAILED" ? "Sync failed" : "Not synced"}
          </Badge>
        </div>
        {polar.status === "FAILED" && polar.error && <p className="mt-2 text-micro text-destructive">{polar.error}</p>}
        {polar.status !== "NOT_REQUIRED" && (
          <Button variant="outline" size="sm" className="mt-3 w-full" disabled={pending} onClick={() => run(() => syncCourseWithPolar(courseId))}>
            {polar.status === "SYNCED" ? "Sync Again" : "Sync with Polar"}
          </Button>
        )}
      </div>
      <p className="mt-5 border-t border-border pt-4 text-micro text-muted-foreground">
        {everPublished
          ? "Published courses can't be deleted, because someone may have bought them. Archive instead."
          : "Drafts are visible only to admins."}
      </p>
    </Card>
  );
}
