"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteLesson } from "@/modules/courses/actions";

export function DeleteLessonButton({ lessonId }: { lessonId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      className="hover:border-destructive hover:text-destructive"
      onClick={() => {
        if (confirm("Delete this lesson? This can't be undone.")) startTransition(() => deleteLesson(lessonId));
      }}
    >
      {pending ? "Deleting…" : "Delete Lesson"}
    </Button>
  );
}
