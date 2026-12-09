/*
 * PLACEHOLDER CATALOG FOR DESIGN ONLY. Every course, instructor, rating,
 * discount, seat count and the guarantee below is invented. Fake ratings,
 * prices that were never charged and false scarcity are illegal in many
 * markets, so replace them with real data before this page goes public.
 * Cards hide any optional field that is missing.
 *
 * The shape is what the LMS or database query should return.
 */

import type { Instructor } from "@/lib/site";

export type CatalogCourse = {
  id: string;
  slug: string;
  title: string;
  /** What the student can do afterwards. */
  outcome: string;
  topic: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  format: "Self-paced" | "Live";
  hours: number;
  lessons: number;
  /** In whole dollars. 0 means free. */
  price: number;
  /** Only set when the course was really sold at this price. */
  originalPrice?: number;
  rating?: { score: number; count: number };
  /** Only set from real data: a real deadline or real remaining seats. */
  urgency?: string;
  /** Faces of real students who agreed to appear. */
  studentAvatars: string[];
  /** Replaces the generated artwork when set. */
  thumbnailUrl?: string;
  /** Two or three characters shown on the generated artwork. */
  glyph: string;
  /** Null hides the instructor. Real courses read it from lib/site.ts. */
  instructor: Instructor | null;
  /** Refund promise to show beside a paid course. Null or missing shows nothing. */
  guarantee?: string | null;
  /** Placeholder course from this file, not from the database. */
  isSample?: boolean;
  /** Set for a signed-in visitor: owned outright, or included in their plan. */
  access?: "owned" | "plan";
  /** Signed-in only: share of lessons completed (0 to 1), and whether they've begun. */
  progress?: { ratio: number; started: boolean };
};

/** 0.4 -> "24 min", 1 -> "1 hour", 18 -> "18 hours". */
export function formatLength(hours: number): string {
  if (hours <= 0) return "Length TBA";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  const rounded = Math.round(hours);
  return `${rounded} ${rounded === 1 ? "hour" : "hours"}`;
}

export const instructor = {
  name: "Alex Rivera",
  bio: "12 years building infrastructure in production.",
  avatar: "/avatars/instructor.svg",
};

export const guarantee = "30-day money-back guarantee";

const sampleCourses: CatalogCourse[] = [
  {
    id: "c1",
    slug: "systems-rust",
    title: "Systems Programming in Rust",
    outcome: "Write fast, memory-safe services without fighting the compiler.",
    topic: "Systems",
    level: "Intermediate",
    format: "Self-paced",
    hours: 18,
    lessons: 96,
    price: 25,
    originalPrice: 39,
    rating: { score: 4.9, count: 1284 },
    urgency: "Sale ends soon",
    studentAvatars: ["/avatars/priya.svg", "/avatars/jonas.svg", "/avatars/amara.svg"],
    glyph: "Rs",
    instructor,
  },
  {
    id: "c2",
    slug: "distributed-go",
    title: "Distributed Services in Go",
    outcome: "Design services that keep working when the network doesn't.",
    topic: "Backend",
    level: "Advanced",
    format: "Self-paced",
    hours: 22,
    lessons: 112,
    price: 25,
    rating: { score: 4.8, count: 912 },
    studentAvatars: ["/avatars/hannah.svg", "/avatars/liam.svg", "/avatars/kwame.svg"],
    glyph: "Go",
    instructor,
  },
  {
    id: "c3",
    slug: "typescript-types",
    title: "TypeScript, From the Type System Up",
    outcome: "Model real domains with types your team can actually maintain.",
    topic: "Frontend",
    level: "Intermediate",
    format: "Self-paced",
    hours: 14,
    lessons: 74,
    price: 25,
    originalPrice: 39,
    rating: { score: 4.9, count: 2036 },
    urgency: "Sale ends soon",
    studentAvatars: ["/avatars/noor.svg", "/avatars/mateo.svg", "/avatars/sofia.svg"],
    glyph: "Ts",
    instructor,
  },
  {
    id: "c4",
    slug: "postgres-internals",
    title: "Postgres Internals for Developers",
    outcome: "Read query plans and fix slow queries with confidence.",
    topic: "Databases",
    level: "Advanced",
    format: "Self-paced",
    hours: 16,
    lessons: 81,
    price: 25,
    rating: { score: 4.9, count: 768 },
    studentAvatars: ["/avatars/tomasz.svg", "/avatars/elena.svg", "/avatars/daniel.svg"],
    glyph: "Pg",
    instructor,
  },
  {
    id: "c5",
    slug: "concurrency-cohort",
    title: "Concurrency Patterns, Live Cohort",
    outcome: "Ship lock-free code in six weeks with weekly code review.",
    topic: "Systems",
    level: "Advanced",
    format: "Live",
    hours: 24,
    lessons: 12,
    price: 149,
    rating: { score: 5.0, count: 186 },
    urgency: "Only 5 seats left",
    studentAvatars: ["/avatars/jonas.svg", "/avatars/hannah.svg", "/avatars/noor.svg"],
    glyph: "Co",
    instructor,
  },
  {
    id: "c6",
    slug: "git-internals",
    title: "Git Internals in One Afternoon",
    outcome: "Recover from any merge mess, because you know how Git stores it.",
    topic: "Tooling",
    level: "Beginner",
    format: "Self-paced",
    hours: 3,
    lessons: 18,
    price: 0,
    rating: { score: 4.8, count: 3410 },
    studentAvatars: ["/avatars/amara.svg", "/avatars/sofia.svg", "/avatars/kwame.svg"],
    glyph: "Git",
    instructor,
  },
  {
    id: "c7",
    slug: "linux-for-developers",
    title: "Linux for Developers",
    outcome: "Debug production boxes from the shell without guesswork.",
    topic: "Systems",
    level: "Beginner",
    format: "Self-paced",
    hours: 10,
    lessons: 58,
    price: 25,
    rating: { score: 4.7, count: 1120 },
    studentAvatars: ["/avatars/liam.svg", "/avatars/mateo.svg", "/avatars/elena.svg"],
    glyph: "Lx",
    instructor,
  },
  {
    id: "c8",
    slug: "networking-sockets",
    title: "Networking From the Socket Up",
    outcome: "Trace any request from browser to database and explain each hop.",
    topic: "Backend",
    level: "Intermediate",
    format: "Self-paced",
    hours: 12,
    lessons: 64,
    price: 25,
    rating: { score: 4.8, count: 654 },
    studentAvatars: ["/avatars/daniel.svg", "/avatars/priya.svg", "/avatars/tomasz.svg"],
    glyph: "Net",
    instructor,
  },
  {
    id: "c9",
    slug: "containers-from-scratch",
    title: "Containers From Scratch",
    outcome: "Build a container runtime, then deploy with real understanding.",
    topic: "Tooling",
    level: "Intermediate",
    format: "Self-paced",
    hours: 9,
    lessons: 47,
    price: 25,
    rating: { score: 4.8, count: 590 },
    studentAvatars: ["/avatars/sofia.svg", "/avatars/noor.svg", "/avatars/jonas.svg"],
    glyph: "Oci",
    instructor,
  },
];

// The invented instructor and guarantee stay on the sample listings only.
export const catalogCourses: CatalogCourse[] = sampleCourses.map((course) => ({ ...course, isSample: true, guarantee }));
