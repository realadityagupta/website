import { catalogCourses } from "@/content/catalog";
import type { CourseDetail } from "@/modules/courses/public-queries";

/*
 * PLACEHOLDER. A light course page for the sample catalog entries, so their
 * cards lead somewhere. The outline is generic and generated from the course's
 * own fields. Real courses come from the admin and replace these.
 */

const outline = (title: string, topic: string) => [
  {
    title: "Getting Started",
    lessons: [`Welcome to ${title}`, "Setting up your environment", "How this course is structured"],
  },
  {
    title: "Core Concepts",
    lessons: [`${topic} fundamentals`, "Reading real-world code", "Common mistakes and how to avoid them"],
  },
  {
    title: "Building the Project",
    lessons: ["Project overview", "Building the first feature", "Testing what you built"],
  },
  {
    title: "Shipping It",
    lessons: ["Debugging and performance", "Deploying to production", "Where to go next"],
  },
];

export function getSampleCourse(slug: string): CourseDetail | null {
  const course = catalogCourses.find((entry) => entry.slug === slug);
  if (!course) return null;

  const sections = outline(course.title, course.topic);
  const lessonCount = sections.reduce((sum, section) => sum + section.lessons.length, 0);
  const perLesson = Math.round((course.hours * 3600) / lessonCount);

  return {
    id: null,
    status: "PUBLISHED",
    updatedAt: null,
    slug: course.slug,
    title: course.title,
    outcome: course.outcome,
    description: `${course.outcome} This is a sample course used to preview the catalog design. Its outline below is a placeholder and will be replaced when the real course is published.`,
    topic: course.topic,
    level: course.level,
    format: course.format,
    price: course.price,
    hours: course.hours,
    lessonCount: course.lessons,
    thumbnailUrl: course.thumbnailUrl,
    glyph: course.glyph,
    instructor: course.instructor,
    guarantee: course.guarantee ?? null,
    isSample: true,
    preview: null,
    sections: sections.map((section, sectionIndex) => ({
      title: section.title,
      lessons: section.lessons.map((title, lessonIndex) => ({
        id: null,
        slug: null,
        hasVideo: false,
        title,
        summary: "",
        isFreePreview: sectionIndex === 0 && lessonIndex < 2,
        durationSeconds: perLesson,
      })),
    })),
  };
}
