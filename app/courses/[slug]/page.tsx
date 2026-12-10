import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatPrice } from "@/components/catalog/course-card";
import { CourseThumb } from "@/components/catalog/course-thumb";
import { TopicIcon } from "@/components/catalog/topic-icon";
import { Curriculum } from "@/components/course/curriculum";
import { LearnerActions, LearnerCurriculum, LearnerProgress, staticCurriculum } from "@/components/course/learner";
import { Trailer } from "@/components/course/trailer";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/landing/hero";
import { ButtonLink } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { Reveal, Spotlight } from "@/components/ui/motion";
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

function Includes({ course }: { course: CourseDetail }) {
  const items = [
    { icon: "M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h4", text: "Written notes with highlighted code" },
    { icon: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0", text: "Progress saved, resume anywhere" },
    { icon: "M5 4h14v12H5zM2 20h20", text: "Watch on phone, tablet or desktop" },
    { icon: "M4 12.5 9 17.5 20 6.5", text: course.price === 0 ? "Free, no payment needed" : "One payment, no expiry" },
  ];

  return (
    <div className="mt-10">
      <p className="text-caption font-medium text-on-page">This course includes</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.text}>
            <Reveal delay={index * 70} className="flex items-center gap-3.5 text-caption text-on-page-muted">
              <IconChip className="size-10 text-on-page-accent">
                <path d={item.icon} />
              </IconChip>
              {item.text}
            </Reveal>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Four headline numbers as small lit cards. Unknown values are left out. */
function Stats({ course }: { course: CourseDetail }) {
  const previews = course.sections.flatMap((section) => section.lessons).filter((lesson) => lesson.isFreePreview).length;
  const stats = [
    { label: course.lessonCount === 1 ? "Lesson" : "Lessons", value: String(course.lessonCount), icon: "M4 6h16M4 12h16M4 18h10" },
    course.hours > 0 && { label: "Of video", value: formatLength(course.hours), icon: "M8 5v14l11-7z" },
    { label: "Level", value: course.level, icon: "M4 20V14M10 20V9M16 20V4" },
    previews > 0 && { label: previews === 1 ? "Free preview" : "Free previews", value: String(previews), icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6" },
  ].filter(Boolean) as { label: string; value: string; icon: string }[];

  return (
    <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((stat, index) => (
        <li key={stat.label}>
          <Reveal delay={index * 80} className="h-full">
            <Spotlight className="h-full rounded-2xl p-4">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-[1.5] text-signal" strokeLinecap="round" strokeLinejoin="round">
                <path d={stat.icon} />
              </svg>
              <p className="mt-4 text-[1.5rem] leading-none tracking-[-0.03em]">{stat.value}</p>
              <p className="mt-1.5 text-micro text-muted-foreground">{stat.label}</p>
            </Spotlight>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

async function CourseContent({ params }: PageProps<"/courses/[slug]">) {
  const course = await findCourse((await params).slug);
  if (!course) notFound();
  const playerId = imagekitId();

  return (
    <>
      <section className="frame grid gap-10 pt-6 pb-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14 lg:pt-8">
        <div className="animate-rise">
          <nav aria-label="Breadcrumb" className="text-caption text-on-page-muted">
            <Link href="/#courses" className="hover:text-on-page">Courses</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span>{course.topic}</span>
          </nav>
          <div className="mt-8 flex items-center gap-4">
            <span className="grid size-14 place-items-center rounded-2xl border border-on-page/20 bg-background/30 text-on-page-accent shadow-(--shadow-card) backdrop-blur-md">
              <TopicIcon topic={course.topic} title={course.title} className="size-7" />
            </span>
            <p className="font-mono text-micro tracking-[0.18em] text-on-page-muted uppercase">
              {course.isSample ? "Sample Course" : course.topic}
              {course.updatedAt && <span className="block">Updated {updatedFormat.format(course.updatedAt)}</span>}
            </p>
          </div>
          <h1 className="mt-6 text-title text-balance text-on-page">{course.title}</h1>
          {course.outcome && <p className="mt-5 max-w-[48ch] text-lead text-on-page-muted">{course.outcome}</p>}
          <Stats course={course} />
          <Includes course={course} />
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

        <Spotlight className="h-fit animate-rise overflow-hidden rounded-2xl shadow-(--shadow-card-hover) [animation-delay:120ms] lg:sticky lg:top-6">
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
            <CourseThumb course={course} lit="left" eager />
          )}
          <div className="p-6 md:p-7">
            <p className="text-display leading-none">{formatPrice(course.price)}</p>
            <p className="mt-1 text-caption text-muted-foreground">
              {course.price === 0 ? "No payment needed" : "One payment. Yours to keep."}
            </p>
            <div className="mt-6">
              <Suspense
                fallback={
                  <div className="grid gap-2.5">
                    <ButtonLink href="#curriculum">See What&apos;s Inside</ButtonLink>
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
          </div>
        </Spotlight>
      </section>

      <Suspense>
        <LearnerProgress course={course} />
      </Suspense>

      <Section id="curriculum" glow="right" className="scroll-mt-24">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <Eyebrow icon="info" className="text-muted-foreground">About This Course</Eyebrow>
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
              <Spotlight className="mt-10 rounded-2xl p-6">
                <p className="text-micro text-muted-foreground">Your Instructor</p>
                <div className="mt-4 flex items-center gap-4">
                  <Avatar src={course.instructor.avatar} name={course.instructor.name} size={56} />
                  <div>
                    <p className="text-lead font-medium tracking-tight">{course.instructor.name}</p>
                    <p className="text-caption text-muted-foreground">{course.instructor.bio}</p>
                  </div>
                </div>
              </Spotlight>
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
