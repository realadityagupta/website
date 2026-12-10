import { Suspense } from "react";
import { CourseCatalog } from "@/components/catalog/course-catalog";
import { Accent, Section, SectionHeader } from "@/components/ui/section";
import { catalogCourses, type CatalogCourse } from "@/content/catalog";
import { getPublishedCourses } from "@/modules/courses/public-queries";
import { Library, type LibraryItem } from "@/components/landing/library";
import { getLibraryProgress } from "@/modules/learning/queries";
import { getViewerAccess } from "@/modules/payments/entitlements";

export async function Courses() {
  // Real, published courses first. The sample listings fill the catalog until there are enough of them.
  const published = await getPublishedCourses();
  const taken = (sample: (typeof catalogCourses)[number]) =>
    published.some((real) => real.slug === sample.slug || real.title.toLowerCase() === sample.title.toLowerCase());
  const courses = [...published, ...catalogCourses.filter((sample) => !taken(sample))];

  return (
    <Section id="courses" glow="center">
      <SectionHeader eyebrow="Course Catalog" icon="library">
        Start With What You <Accent>Need Next</Accent>
      </SectionHeader>
      <p className="mt-4 max-w-[46ch] text-lead text-muted-foreground">
        Find a course by goal, level or format. Every one starts with a free preview.
      </p>
      {/* The public catalog renders at once; a signed-in visitor's copy streams in with their courses first. */}
      <Suspense fallback={<CourseCatalog courses={courses} />}>
        <PersonalCatalog courses={courses} />
      </Suspense>
    </Section>
  );
}

async function PersonalCatalog({ courses }: { courses: CatalogCourse[] }) {
  const viewer = await getViewerAccess();
  if (!viewer) return <CourseCatalog courses={courses} />;

  const { owned } = viewer;
  const plan = owned.lifetime ? "Lifetime" : owned.allAccess ? "All-Access" : null;
  const real = courses.filter((course) => !course.isSample);
  const progress = await getLibraryProgress(
    viewer.user.id,
    real.map((course) => course.id),
  );

  // The library: courses bought outright, plus plan or free courses the learner has begun.
  const library: LibraryItem[] = real
    .filter((course) => owned.courseIds.has(course.id) || ((plan || course.price === 0) && progress.get(course.id)?.started))
    .map((course) => ({ course, progress: progress.get(course.id) ?? null }));
  const inLibrary = new Set(library.map((item) => item.course.id));

  // The catalog keeps everything else, for browsing and buying.
  const rest = courses
    .filter((course) => !inLibrary.has(course.id))
    .map((course): CatalogCourse => (plan && !course.isSample && course.price > 0 ? { ...course, access: "plan" } : course));

  return (
    <>
      <Library items={library} plan={plan} />
      <CourseCatalog courses={rest} />
    </>
  );
}
