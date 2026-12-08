import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const courseStatus = pgEnum("course_status", ["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const courseLevel = pgEnum("course_level", ["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
export const mediaKind = pgEnum("media_kind", ["IMAGE", "VIDEO"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** A file stored in ImageKit. Rows are created only after the server verifies the upload. */
export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: mediaKind("kind").notNull(),
  imagekitFileId: text("imagekit_file_id").notNull().unique(),
  filePath: text("file_path").notNull(),
  url: text("url").notNull(),
  isPrivate: boolean("is_private").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  durationSeconds: integer("duration_seconds"),
  /** neon_auth.user.id of the admin who uploaded it. */
  uploadedBy: uuid("uploaded_by").notNull(),
  createdAt: timestamps.createdAt,
});

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    /** What the student can do afterwards. */
    outcome: text("outcome").notNull().default(""),
    description: text("description").notNull().default(""),
    topic: text("topic").notNull().default(""),
    level: courseLevel("level").notNull().default("BEGINNER"),
    status: courseStatus("status").notNull().default("DRAFT"),
    priceCents: integer("price_cents").notNull().default(2500),
    thumbnailAssetId: uuid("thumbnail_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
    /** Set the first time the course is published. Once set, the course can only be archived. */
    firstPublishedAt: timestamp("first_published_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("courses_status_idx").on(t.status)],
);

export const sections = pgTable(
  "sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    ...timestamps,
  },
  (t) => [index("sections_course_idx").on(t.courseId, t.position)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => sections.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    summary: text("summary").notNull().default(""),
    /** Markdown, rendered without raw HTML. */
    content: text("content").notNull().default(""),
    isFreePreview: boolean("is_free_preview").notNull().default(false),
    videoAssetId: uuid("video_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
    durationSeconds: integer("duration_seconds"),
    position: integer("position").notNull(),
    ...timestamps,
  },
  (t) => [
    index("lessons_section_idx").on(t.sectionId, t.position),
    uniqueIndex("lessons_course_slug_idx").on(t.courseId, t.slug),
    index("lessons_preview_idx").on(t.courseId).where(sql`${t.isFreePreview}`),
  ],
);

export type Course = typeof courses.$inferSelect;
export type Section = typeof sections.$inferSelect;
export type Lesson = typeof lessons.$inferSelect;
export type MediaAsset = typeof mediaAssets.$inferSelect;

/**
 * Where a learner is in one lesson. Position and completion are independent,
 * so rewatching a finished lesson never un-completes it.
 */
export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** neon_auth.user.id */
    userId: uuid("user_id").notNull(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    positionSeconds: integer("position_seconds").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    lastWatchedAt: timestamp("last_watched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("lesson_progress_user_lesson_idx").on(t.userId, t.lessonId),
    index("lesson_progress_user_course_idx").on(t.userId, t.courseId, t.lastWatchedAt),
  ],
);

export type LessonProgress = typeof lessonProgress.$inferSelect;

/**
 * Fixed-window request counters for rate limiting (Plan.md, assumption 14).
 * One row per bucket and client. Expired rows are pruned opportunistically.
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  hits: integer("hits").notNull().default(0),
});
