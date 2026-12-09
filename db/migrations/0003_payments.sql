CREATE TYPE "public"."entitlement_scope" AS ENUM('COURSE', 'ALL_ACCESS');--> statement-breakpoint
CREATE TYPE "public"."entitlement_source" AS ENUM('COURSE_PURCHASE', 'LIFETIME_PURCHASE', 'SUBSCRIPTION');--> statement-breakpoint
CREATE TYPE "public"."operation_status" AS ENUM('PENDING', 'DONE', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."plan_kind" AS ENUM('MONTHLY', 'LIFETIME');--> statement-breakpoint
CREATE TYPE "public"."purchase_status" AS ENUM('PAID', 'PARTIALLY_REFUNDED', 'REFUNDED');--> statement-breakpoint
CREATE TYPE "public"."sync_status" AS ENUM('PENDING', 'SYNCED', 'FAILED', 'NOT_REQUIRED');--> statement-breakpoint
CREATE TABLE "course_purchases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"polar_order_id" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"refunded_amount_cents" integer DEFAULT 0 NOT NULL,
	"status" "purchase_status" DEFAULT 'PAID' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_purchases_polar_order_id_unique" UNIQUE("polar_order_id")
);
--> statement-breakpoint
CREATE TABLE "entitlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"scope" "entitlement_scope" NOT NULL,
	"course_id" uuid,
	"source_type" "entitlement_source" NOT NULL,
	"source_id" text NOT NULL,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lifetime_purchases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"polar_order_id" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"refunded_amount_cents" integer DEFAULT 0 NOT NULL,
	"status" "purchase_status" DEFAULT 'PAID' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lifetime_purchases_polar_order_id_unique" UNIQUE("polar_order_id")
);
--> statement-breakpoint
CREATE TABLE "plans" (
	"kind" "plan_kind" PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer NOT NULL,
	"polar_product_id" text,
	"polar_price_id" text,
	"polar_synced_price_cents" integer,
	"polar_sync_status" "sync_status" DEFAULT 'PENDING' NOT NULL,
	"polar_sync_error" text,
	"polar_synced_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "polar_customers" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"polar_customer_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "polar_customers_polar_customer_id_unique" UNIQUE("polar_customer_id")
);
--> statement-breakpoint
CREATE TABLE "polar_operations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"status" "operation_status" DEFAULT 'PENDING' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"polar_subscription_id" text NOT NULL,
	"polar_product_id" text NOT NULL,
	"status" text NOT NULL,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"current_period_end" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"polar_modified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_polar_subscription_id_unique" UNIQUE("polar_subscription_id")
);
--> statement-breakpoint
CREATE TABLE "webhook_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "polar_product_id" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "polar_price_id" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "polar_synced_price_cents" integer;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "polar_sync_status" "sync_status" DEFAULT 'PENDING' NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "polar_sync_error" text;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "polar_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "course_purchases" ADD CONSTRAINT "course_purchases_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_purchases_user_idx" ON "course_purchases" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "course_purchases_course_idx" ON "course_purchases" USING btree ("course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "entitlements_source_idx" ON "entitlements" USING btree ("source_type","source_id");--> statement-breakpoint
CREATE INDEX "entitlements_user_idx" ON "entitlements" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "lifetime_purchases_user_idx" ON "lifetime_purchases" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "polar_operations_due_idx" ON "polar_operations" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE INDEX "subscriptions_user_idx" ON "subscriptions" USING btree ("user_id");--> statement-breakpoint
INSERT INTO "plans" ("kind", "name", "price_cents") VALUES ('MONTHLY', 'All-Access', 5000), ('LIFETIME', 'Lifetime', 25000) ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "courses" SET "polar_sync_status" = 'NOT_REQUIRED' WHERE "price_cents" = 0;
