import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatPrice } from "@/components/catalog/course-card";
import { CourseThumb } from "@/components/catalog/course-thumb";
import { Curriculum } from "@/components/course/curriculum";
import { LearnerActions, LearnerCurriculum, LearnerProgress, staticCurriculum } from "@/components/course/learner";
import { Trailer } from "@/components/course/trailer";
import { SiteFooter } from "@/components/landing/closing";
import { SiteHeader } from "@/components/landing/hero";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/field";
import { Accent, Eyebrow, Section } from "@/components/ui/section";
import { Avatar } from "@/components/ui/testimonial-card";
import { formatLength } from "@/content/catalog";
import { getSampleCourse } from "@/content/sample-course-detail";
import { imagekitId } from "@/lib/media/imagekit";
import { getPublishedCourse, type CourseDetail } from "@/modules/courses/public-queries";

async function findCourse(slug: string): Promise<CourseDetail | null> {
  return (await getPublishedCourse(slug)) ?? getSampleCourse(slug);
}

export async function generateMetadata({ params }: PageProps<"/courses/[slug]">): Promise<Metadata> {
  const course = await findCourse((await params).slug);
  return course ? { title: course.title, description: course.outcome } : { title: "Course Not Found" };
}

const updatedFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-[1.5] text-signal">
      <path d={d} />
    </svg>
  );
}

function Includes({ course }: { course: CourseDetail }) {
  const previews = course.sections.flatMap((section) => section.lessons).filter((lesson) => lesson.isFreePreview).length;
  const items = [
    course.hours > 0 && { icon: "M8 5v14l11-7z", text: `${formatLength(course.hours)} of video` },
    course.lessonCount > 0 && { icon: "M4 6h16M4 12h16M4 18h10", text: `${course.lessonCount} ${course.lessonCount === 1 ? "lesson" : "lessons"}` },
    { icon: "M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4", text: "Written notes with highlighted code" },
    { icon: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0", text: "Progress saved, resume anywhere" },
    previews > 0 && { icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6", text: `${previews} free preview ${previews === 1 ? "lesson" : "lessons"}` },
    { icon: "M5 4h14v12H5zM2 20h20", text: "Watch on phone, tablet or desktop" },
  ].filter(Boolean) as { icon: string; text: string }[];

  return (
    <div className="mt-6 border-t border-border pt-5">
      <p className="text-caption font-medium">This course includes</p>
      <ul className="mt-3 space-y-2.5 text-caption text-muted-foreground">
        {items.map((item) => (
          <li key={item.text} className="flex items-center gap-2.5">
            <Icon d={item.icon} />
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

async function CourseContent({ params }: PageProps<"/courses/[slug]">) {
  const course = await findCourse((await params).slug);
  if (!course) notFound();
  const playerId = imagekitId();

  const facts = [
    course.level,
    course.lessonCount > 0 && `${course.lessonCount} ${course.lessonCount === 1 ? "lesson" : "lessons"}`,
    course.hours > 0 && formatLength(course.hours),
    course.format,
    course.updatedAt && `Updated ${updatedFormat.format(course.updatedAt)}`,
  ].filter(Boolean);

  return (
    <>
      <section className="frame grid gap-10 pt-6 pb-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14 lg:pt-8">
        <div className="animate-rise">
          <nav aria-label="Breadcrumb" className="text-caption text-on-page-muted">
            <Link href="/#courses" className="hover:text-on-page">Courses</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span>{course.topic}</span>
          </nav>
          <Eyebrow className="mt-8 text-on-page">{course.isSample ? "Sample Course" : course.topic}</Eyebrow>
          <h1 className="mt-5 text-title text-on-page">{course.title}</h1>
          {course.outcome && <p className="mt-5 max-w-[48ch] text-lead text-on-page-muted">{course.outcome}</p>}
          <ul className="mt-6 flex flex-wrap gap-2">
            {facts.map((fact) => (
              <li key={String(fact)} className="rounded-full border border-on-page/25 px-3 py-1 text-micro text-on-page">
                {fact}
              </li>
            ))}
          </ul>
          {course.instructor && (
            <div className="mt-8 flex items-center gap-3">
              <Avatar src={course.instructor.avatar} name={course.instructor.name} size={44} />
              <p className="text-caption text-on-page">
                <span className="block text-on-page-muted">Taught by</span>
                <span className="block font-medium">{course.instructor.name}</span>
              </p>
            </div>
          )}
        </div>

        <Card className="h-fit animate-rise overflow-hidden p-0 md:p-0 [animation-delay:120ms] lg:sticky lg:top-6">
          {course.preview && playerId ? (
            <Trailer
              lessonId={course.preview.id}
              src={course.preview.videoUrl}
              title={course.preview.title}
              imagekitId={playerId}
              thumbnailUrl={course.thumbnailUrl}
              glyph={course.glyph}
            />
          ) : (
            <CourseThumb course={course} lit="left" />
          )}
          <div className="p-6">
            <p className="text-display leading-none">{formatPrice(course.price)}</p>
            <p className="mt-1 text-caption text-muted-foreground">
              {course.price === 0 ? "No payment needed" : "One payment. Yours to keep."}
            </p>
            <div className="mt-6">
              <Suspense
                fallback={
                  <div className="grid gap-2.5">
                    <ButtonLink href="/#licenses">Enroll Now</ButtonLink>
                    <ButtonLink href="#curriculum" variant="outline">See the Curriculum</ButtonLink>
                  </div>
                }
              >
                <LearnerActions course={course} />
              </Suspense>
            </div>
            {course.price > 0 && course.guarantee && (
              <p className="mt-4 text-center text-micro text-muted-foreground">{course.guarantee}</p>
            )}
            <Includes course={course} />
          </div>
        </Card>
      </section>

      <Suspense>
        <LearnerProgress course={course} />
      </Suspense>

      <Section id="curriculum" glow="right" className="scroll-mt-6">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <Eyebrow className="text-muted-foreground">About This Course</Eyebrow>
            <h2 className="mt-5 text-title">
              What You&apos;ll <Accent>Learn</Accent>
            </h2>
            {course.description && (
              <div className="mt-6 space-y-4 text-body text-muted-foreground">
                {course.description.split(/\n{2,}/).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            )}
            {course.instructor && (
              <Card className="mt-10">
                <p className="text-micro text-muted-foreground">Your Instructor</p>
                <div className="mt-4 flex items-center gap-4">
                  <Avatar src={course.instructor.avatar} name={course.instructor.name} size={56} />
                  <div>
                    <p className="text-lead font-medium tracking-tight">{course.instructor.name}</p>
                    <p className="text-caption text-muted-foreground">{course.instructor.bio}</p>
                  </div>
                </div>
              </Card>
            )}
          </div>
          <div>
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 className="text-heading">{course.isSample ? "Course Outline" : "Curriculum"}</h2>
              <p className="text-micro text-muted-foreground">
                {course.sections.length} sections · {course.lessonCount} lessons
                {course.hours > 0 && ` · ${formatLength(course.hours)}`}
              </p>
            </div>
            {course.sections.length === 0 ? (
              <p className="text-body text-muted-foreground">The curriculum is being prepared.</p>
            ) : (
              <Suspense fallback={<Curriculum sections={staticCurriculum(course)} />}>
                <LearnerCurriculum course={course} />
              </Suspense>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}

export default function CoursePage(props: PageProps<"/courses/[slug]">) {
  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="frame h-[60vh] animate-pulse" aria-busy="true" />}>
          <CourseContent {...props} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
