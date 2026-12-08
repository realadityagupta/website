import { CourseCatalog } from "@/components/catalog/course-catalog";
import { Accent, Section, SectionHeader } from "@/components/ui/section";
import { catalogCourses } from "@/content/catalog";
import { getPublishedCourses } from "@/modules/courses/public-queries";

export async function Courses() {
  // Real, published courses first. The sample listings fill the catalog until there are enough of them.
  const published = await getPublishedCourses();
  const taken = (sample: (typeof catalogCourses)[number]) =>
    published.some((real) => real.slug === sample.slug || real.title.toLowerCase() === sample.title.toLowerCase());
  const courses = [...published, ...catalogCourses.filter((sample) => !taken(sample))];

  return (
    <Section id="courses" glow="center">
      <SectionHeader eyebrow="Course Catalog">
        Start With What You <Accent>Need Next</Accent>
      </SectionHeader>
      <p className="mt-4 max-w-[46ch] text-lead text-muted-foreground">
        Find a course by goal, level or format. Every one starts with a free preview.
      </p>
      <CourseCatalog courses={courses} />
    </Section>
  );
}
