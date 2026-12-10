CREATE TYPE "public"."summary_status" AS ENUM('NONE', 'PROCESSING', 'DONE', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."transcript_source" AS ENUM('UPLOAD', 'PASTE', 'WHISPER');--> statement-breakpoint
CREATE TABLE "ai_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lesson_ai" (
	"lesson_id" uuid PRIMARY KEY NOT NULL,
	"transcript" text DEFAULT '' NOT NULL,
	"transcript_source" "transcript_source",
	"transcript_updated_at" timestamp with time zone,
	"summary" text DEFAULT '' NOT NULL,
	"summary_status" "summary_status" DEFAULT 'NONE' NOT NULL,
	"summary_error" text,
	"summary_model" text,
	"summary_updated_at" timestamp with time zone,
	"processing_started_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "ai_questions" ADD CONSTRAINT "ai_questions_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_ai" ADD CONSTRAINT "lesson_ai_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_questions_user_lesson_idx" ON "ai_questions" USING btree ("user_id","lesson_id","created_at");