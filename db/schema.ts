import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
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
export const syncStatus = pgEnum("sync_status", ["PENDING", "SYNCED", "FAILED", "NOT_REQUIRED"]);
export const planKind = pgEnum("plan_kind", ["MONTHLY", "LIFETIME"]);
export const purchaseStatus = pgEnum("purchase_status", ["PAID", "PARTIALLY_REFUNDED", "REFUNDED"]);
export const entitlementScope = pgEnum("entitlement_scope", ["COURSE", "ALL_ACCESS"]);
export const entitlementSource = pgEnum("entitlement_source", ["COURSE_PURCHASE", "LIFETIME_PURCHASE", "SUBSCRIPTION"]);
export const operationStatus = pgEnum("operation_status", ["PENDING", "DONE", "FAILED"]);
export const transcriptSource = pgEnum("transcript_source", ["UPLOAD", "PASTE", "WHISPER"]);
export const summaryStatus = pgEnum("summary_status", ["NONE", "PROCESSING", "DONE", "FAILED"]);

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
    /** The Polar product that sells this course. Null until first synced; free courses never have one. */
    polarProductId: text("polar_product_id"),
    /** The Polar price currently on that product, kept so a price change can replace it. */
    polarPriceId: text("polar_price_id"),
    polarSyncedPriceCents: integer("polar_synced_price_cents"),
    polarSyncStatus: syncStatus("polar_sync_status").notNull().default("PENDING"),
    polarSyncError: text("polar_sync_error"),
    polarSyncedAt: timestamp("polar_synced_at", { withTimezone: true }),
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
 * AI data for one lesson (AI_FEATURES.md): its transcript and the cached
 * summary. Kept apart from lessons so lessons.summary (the short description)
 * is never touched, and so big transcripts stay out of lesson queries.
 */
export const lessonAi = pgTable("lesson_ai", {
  lessonId: uuid("lesson_id")
    .primaryKey()
    .references(() => lessons.id, { onDelete: "cascade" }),
  transcript: text("transcript").notNull().default(""),
  transcriptSource: transcriptSource("transcript_source"),
  transcriptUpdatedAt: timestamp("transcript_updated_at", { withTimezone: true }),
  /** Markdown from the model, rendered without raw HTML. */
  summary: text("summary").notNull().default(""),
  summaryStatus: summaryStatus("summary_status").notNull().default("NONE"),
  /** A short, safe reason for the admin; never a raw provider error. */
  summaryError: text("summary_error"),
  summaryModel: text("summary_model"),
  summaryUpdatedAt: timestamp("summary_updated_at", { withTimezone: true }),
  /** Set while generating, so two clicks can't spend the quota twice. */
  processingStartedAt: timestamp("processing_started_at", { withTimezone: true }),
});

/** A learner's private Ask AI question about a lesson, and the answer. */
export const aiQuestions = pgTable(
  "ai_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** neon_auth.user.id */
    userId: uuid("user_id").notNull(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("ai_questions_user_lesson_idx").on(t.userId, t.lessonId, t.createdAt),
    // Usage counts: a learner's answers in the last 24 hours, and the site's.
    index("ai_questions_user_created_idx").on(t.userId, t.createdAt),
    index("ai_questions_created_idx").on(t.createdAt),
  ],
);

export type LessonAi = typeof lessonAi.$inferSelect;
export type AiQuestion = typeof aiQuestions.$inferSelect;

/**
 * Fixed-window request counters for rate limiting (Plan.md, assumption 14).
 * One row per bucket and client. Expired rows are pruned opportunistically.
 */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
  hits: integer("hits").notNull().default(0),
});

// --- Payments (Plan.md, Phase 4) ---------------------------------------------

/** The two all-access products. Prices are edited in the admin and pushed to Polar. */
export const plans = pgTable("plans", {
  kind: planKind("kind").primaryKey(),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull(),
  polarProductId: text("polar_product_id"),
  polarPriceId: text("polar_price_id"),
  polarSyncedPriceCents: integer("polar_synced_price_cents"),
  polarSyncStatus: syncStatus("polar_sync_status").notNull().default("PENDING"),
  polarSyncError: text("polar_sync_error"),
  polarSyncedAt: timestamp("polar_synced_at", { withTimezone: true }),
  updatedAt: timestamps.updatedAt,
});

/** Links a signed-in user to their Polar customer. Written from webhooks. */
export const polarCustomers = pgTable("polar_customers", {
  userId: uuid("user_id").primaryKey(),
  polarCustomerId: text("polar_customer_id").notNull().unique(),
  createdAt: timestamps.createdAt,
});

// Payment facts. Never deleted: refunds change their status instead.

export const coursePurchases = pgTable(
  "course_purchases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    courseId: uuid("course_id").notNull().references(() => courses.id, { onDelete: "restrict" }),
    polarOrderId: text("polar_order_id").notNull().unique(),
    amountCents: integer("amount_cents").notNull(),
    refundedAmountCents: integer("refunded_amount_cents").notNull().default(0),
    status: purchaseStatus("status").notNull().default("PAID"),
    ...timestamps,
  },
  (t) => [index("course_purchases_user_idx").on(t.userId), index("course_purchases_course_idx").on(t.courseId)],
);

export const lifetimePurchases = pgTable(
  "lifetime_purchases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    polarOrderId: text("polar_order_id").notNull().unique(),
    amountCents: integer("amount_cents").notNull(),
    refundedAmountCents: integer("refunded_amount_cents").notNull().default(0),
    status: purchaseStatus("status").notNull().default("PAID"),
    ...timestamps,
  },
  (t) => [index("lifetime_purchases_user_idx").on(t.userId)],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    polarSubscriptionId: text("polar_subscription_id").notNull().unique(),
    polarProductId: text("polar_product_id").notNull(),
    status: text("status").notNull(),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** Polar's modified_at for the state stored here. Older deliveries are ignored. */
    polarModifiedAt: timestamp("polar_modified_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("subscriptions_user_idx").on(t.userId)],
);

/** Every verified webhook delivery. The primary key makes replays harmless. */
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  payload: jsonb("payload").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Who may access what. Derived from the payment facts; only the entitlements
 * module writes here. Several rows per user are fine: revoking one leaves the
 * others intact.
 */
export const entitlements = pgTable(
  "entitlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull(),
    scope: entitlementScope("scope").notNull(),
    courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }),
    sourceType: entitlementSource("source_type").notNull(),
    /** The purchase or subscription row behind this grant. */
    sourceId: text("source_id").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("entitlements_source_idx").on(t.sourceType, t.sourceId),
    index("entitlements_user_idx").on(t.userId),
  ],
);

/** Outgoing Polar calls that must eventually succeed, retried by the cron job. */
export const polarOperations = pgTable(
  "polar_operations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: text("type").notNull(),
    payload: jsonb("payload").notNull(),
    status: operationStatus("status").notNull().default("PENDING"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [index("polar_operations_due_idx").on(t.status, t.nextAttemptAt)],
);

export type Entitlement = typeof entitlements.$inferSelect;
export type Plan = typeof plans.$inferSelect;
