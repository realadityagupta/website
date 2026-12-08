import { z } from "zod";

export const LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type CourseStatus = (typeof STATUSES)[number];

export const levelLabels: Record<(typeof LEVELS)[number], string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export const statusLabels: Record<CourseStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

/** "TypeScript, From the Ground Up" -> "typescript-from-the-ground-up" */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const slug = z
  .string()
  .trim()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.");

export const courseSchema = z
  .object({
    title: z.string().trim().min(3, "Give the course a title of at least 3 characters.").max(120),
    slug: z.union([slug, z.literal("")]),
    outcome: z.string().trim().max(200, "Keep the outcome under 200 characters."),
    description: z.string().trim().max(5000),
    topic: z.string().trim().max(40),
    level: z.enum(LEVELS),
    price: z.coerce
      .number({ error: "Enter a price in dollars." })
      .min(0, "Price can't be negative.")
      .max(10_000, "That price looks too high."),
  })
  .transform(({ price, ...rest }) => ({
    ...rest,
    slug: rest.slug || slugify(rest.title),
    priceCents: Math.round(price * 100),
  }));

export const lessonSchema = z
  .object({
    title: z.string().trim().min(2, "Give the lesson a title.").max(160),
    slug: z.union([slug, z.literal("")]),
    summary: z.string().trim().max(300),
    content: z.string().max(100_000),
    isFreePreview: z.boolean(),
  })
  .transform((data) => ({ ...data, slug: data.slug || slugify(data.title) }));

export const titleSchema = z.string().trim().min(2, "Enter a title.").max(160);
export const idSchema = z.uuid();

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}

export function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/** Lowest free slug: "intro", then "intro-2", "intro-3"... given the slugs already taken. */
export function nextFreeSlug(base: string, taken: Iterable<string>): string {
  const root = base || "lesson";
  const used = new Set(taken);
  if (!used.has(root)) return root;
  for (let n = 2; ; n++) {
    const candidate = `${root}-${n}`;
    if (!used.has(candidate)) return candidate;
  }
}
