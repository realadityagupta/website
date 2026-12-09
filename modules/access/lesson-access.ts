export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type LessonAccessInput = {
  isAdmin: boolean;
  courseStatus: CourseStatus;
  isFreePreview: boolean;
  /** A $0 course: there's nothing to buy, so every published lesson is open. */
  isFreeCourse?: boolean;
  /** True when the viewer holds an entitlement that grants this course. */
  ownsCourse: boolean;
};

export type LessonAccess =
  | { allowed: true; reason: "admin" | "owner" | "preview" | "free" }
  | { allowed: false; reason: "locked" | "unavailable" };

/**
 * The single rule for who may watch a lesson, in Plan.md's order: admin,
 * course visibility, free preview, then entitlement. Pages, the video signer
 * and progress saving all call this, so they can never disagree.
 */
export function decideLessonAccess({ isAdmin, courseStatus, isFreePreview, isFreeCourse = false, ownsCourse }: LessonAccessInput): LessonAccess {
  if (isAdmin) return { allowed: true, reason: "admin" };
  // Drafts are invisible. Archived courses stay open only to people who already own them.
  if (courseStatus === "DRAFT") return { allowed: false, reason: "unavailable" };
  if (courseStatus === "ARCHIVED") return ownsCourse ? { allowed: true, reason: "owner" } : { allowed: false, reason: "unavailable" };
  if (isFreePreview) return { allowed: true, reason: "preview" };
  if (isFreeCourse) return { allowed: true, reason: "free" };
  if (ownsCourse) return { allowed: true, reason: "owner" };
  return { allowed: false, reason: "locked" };
}
