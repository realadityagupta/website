import { CourseCatalog } from "@/components/catalog/course-catalog";
import { Accent, Section, SectionHeader } from "@/components/ui/section";
import { catalogCourses } from "@/content/catalog";

export function Courses() {
  return (
    <Section id="courses" glow="center">
      <SectionHeader eyebrow="Course Catalog">
        Start With What You <Accent>Need Next</Accent>
      </SectionHeader>
      <p className="mt-4 max-w-[46ch] text-lead text-muted-foreground">
        Find a course by goal, level or format. Every one starts with a free preview.
      </p>
      <CourseCatalog courses={catalogCourses} />
    </Section>
  );
}
