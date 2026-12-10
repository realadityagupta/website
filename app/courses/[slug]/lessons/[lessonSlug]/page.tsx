import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HeaderAccount } from "@/components/auth/header-account";
import { CompleteButton } from "@/components/course/complete-button";
import { courseCheckoutHref } from "@/components/course/learner";
import { Curriculum, ProgressBar, type CurriculumSection } from "@/components/course/curriculum";
import { LessonAiSection } from "@/components/course/lesson-ai";
import { LessonNotes } from "@/components/course/lesson-notes";
import { ReportProblemButton } from "@/components/site/report-problem-button";
import { LessonVideo } from "@/components/course/lesson-video";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { imagekitId } from "@/lib/media/imagekit";
import { getLessonPage, getViewer, type LessonPageData } from "@/modules/learning/queries";

export const metadata: Metadata = { title: "Lesson", robots: { index: false } };
// Ask AI (a server action on this page) can wait on a slow free AI provider.
export const maxDuration = 60;

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="dark" className="field-corner-right grain relative grid aspect-video place-items-center rounded-table p-6 text-center text-foreground">
      <div className="max-w-md">{children}</div>
    </div>
  );
}

function Player({ data }: { data: LessonPageData }) {
  const { lesson } = data;
  const playerId = imagekitId();

  if (!lesson.access.allowed) {
    return (
      <Panel>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="mx-auto size-8 fill-none stroke-current stroke-[1.5] text-signal">
          <rect x="5" y="10.5" width="14" height="10" rx="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
        </svg>
        <p className="mt-4 text-heading">This lesson is part of the full course</p>
        <p className="mt-2 text-body text-muted-foreground">Enroll to unlock every lesson, with your progress saved as you go.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href={courseCheckoutHref(data.course.slug)} prefetch={false}>
            Buy Course
          </ButtonLink>
          <ButtonLink href="/checkout?kind=monthly" prefetch={false} variant="outline">
            Get All-Access
          </ButtonLink>
          {!data.signedIn && (
            <ButtonLink href="/auth/sign-in" variant="outline">
              Sign In
            </ButtonLink>
          )}
        </div>
      </Panel>
    );
  }
  if (!lesson.videoUrl) {
    return (
      <Panel>
        <p className="text-heading">No video for this lesson</p>
        <p className="mt-2 text-body text-muted-foreground">The notes below cover everything in it.</p>
      </Panel>
    );
  }
  if (!playerId) {
    return (
      <Panel>
        <p className="text-body">The video player isn&apos;t configured. Set IMAGEKIT_URL_ENDPOINT or IMAGEKIT_ID.</p>
      </Panel>
    );
  }
  return (
    <LessonVideo
      key={lesson.id}
      lessonId={lesson.id}
      src={lesson.videoUrl}
      title={lesson.title}
      imagekitId={playerId}
      startAt={lesson.progress?.completed ? 0 : (lesson.progress?.positionSeconds ?? 0)}
      completed={lesson.progress?.completed ?? false}
      trackProgress={data.signedIn}
    />
  );
}

function toSections(data: LessonPageData): CurriculumSection[] {
  return data.sections.map((section) => ({
    key: section.id,
    title: section.title,
    lessons: section.lessons.map((lesson) => ({
      key: lesson.id,
      title: lesson.title,
      durationSeconds: lesson.durationSeconds,
      isFreePreview: lesson.isFreePreview,
      href: lesson.access.allowed ? `/courses/${data.course.slug}/lessons/${lesson.slug}` : null,
      locked: !lesson.access.allowed,
      completed: lesson.progress?.completed ?? false,
      current: lesson.id === data.lesson.id,
    })),
  }));
}

function NavButton({ data, which }: { data: LessonPageData; which: "previous" | "next" }) {
  const target = data[which];
  if (!target) return <span />;
  const label = which === "previous" ? "Previous" : "Next";
  return (
    <Link
      href={`/courses/${data.course.slug}/lessons/${target.slug}`}
      className={`group flex min-w-0 flex-1 flex-col rounded-table border border-border bg-card/60 p-4 transition-colors hover:border-line ${which === "next" ? "items-end text-right" : ""}`}
    >
      <span className="text-micro text-muted-foreground">{which === "previous" ? "← " : ""}{label}{which === "next" ? " →" : ""}</span>
      <span className="mt-1 max-w-full truncate text-caption font-medium">{target.title}</span>
    </Link>
  );
}

async function LessonContent({ params }: PageProps<"/courses/[slug]/lessons/[lessonSlug]">) {
  const { slug, lessonSlug } = await params;
  const data = await getLessonPage(slug, lessonSlug, await getViewer());
  if (!data) notFound();
  const { lesson } = data;
  const share = data.totalCount ? data.completedCount / data.totalCount : 0;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="flex h-14 items-center gap-4 px-4 md:px-6">
          <Link href={`/courses/${data.course.slug}`} className="flex min-w-0 items-center gap-2 text-caption hover:text-foreground">
            <span aria-hidden="true" className="text-muted-foreground">←</span>
            <span className="truncate font-medium">{data.course.title}</span>
          </Link>
          <div className="ml-auto hidden items-center gap-3 sm:flex">
            {data.signedIn && (
              <>
                <span className="text-micro text-muted-foreground tabular-nums">
                  {data.completedCount}/{data.totalCount} complete
                </span>
                <div className="w-32">
                  <ProgressBar value={share} label="Course progress" />
                </div>
              </>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <HeaderAccount />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <main className="min-w-0 px-4 py-6 md:px-8 lg:px-10">
          <div className="mx-auto max-w-5xl">
            <Player data={data} />

            <div className="mt-8 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                <Eyebrow icon="list" className="text-muted-foreground">{lesson.sectionTitle}</Eyebrow>
                <h1 className="mt-4 text-title">{lesson.title}</h1>
                {lesson.summary && <p className="mt-3 max-w-[60ch] text-lead text-muted-foreground">{lesson.summary}</p>}
                {lesson.isFreePreview && <Badge tone="signal" className="mt-4">Free preview</Badge>}
              </div>
              <div className="flex shrink-0 flex-col items-start gap-3 md:items-end">
                {lesson.access.allowed && (
                  <CompleteButton lessonId={lesson.id} completed={lesson.progress?.completed ?? false} signedIn={data.signedIn} />
                )}
                {/* Video won't play, notes are wrong: the report arrives with this lesson's replay attached. */}
                <ReportProblemButton source="lesson" tags={{ course: data.course.slug, lesson: lesson.slug }} variant="link" className="text-caption text-muted-foreground">
                  Report a Problem With This Lesson
                </ReportProblemButton>
              </div>
            </div>

            {lesson.access.allowed && lesson.content.trim() && (
              <section className="mt-10 border-t border-border pt-8" aria-labelledby="notes-heading">
                <h2 id="notes-heading" className="text-heading">Lesson Notes</h2>
                <LessonNotes markdown={lesson.content} />
              </section>
            )}

            {/* Summary and Ask AI describe the lesson's content, so they follow the video's access rule. */}
            {lesson.access.allowed && (
              <Suspense fallback={<div className="mt-10 h-40 animate-pulse rounded-[10px] bg-muted" aria-busy="true" />}>
                <LessonAiSection lessonId={lesson.id} />
              </Suspense>
            )}

            <nav aria-label="Lesson navigation" className="mt-12 flex gap-3 border-t border-border pt-6">
              <NavButton data={data} which="previous" />
              <NavButton data={data} which="next" />
            </nav>
          </div>
        </main>

        <aside aria-label="Course content" className="border-t border-border lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:border-t-0 lg:border-l">
          <div className="border-b border-border px-4 py-4">
            <p className="text-caption font-medium">Course Content</p>
            <p className="mt-1 text-micro text-muted-foreground">
              {data.signedIn ? `${Math.round(share * 100)}% complete` : "Sign in to save your progress"}
            </p>
          </div>
          <Curriculum sections={toSections(data)} compact />
        </aside>
      </div>
    </>
  );
}

export default function LessonPage(props: PageProps<"/courses/[slug]/lessons/[lessonSlug]">) {
  return (
    <div className="field-page relative isolate flex min-h-dvh flex-1 flex-col bg-no-repeat">
      <Suspense fallback={<div className="m-6 aspect-video max-w-5xl animate-pulse rounded-table bg-muted" aria-busy="true" />}>
        <LessonContent {...props} />
      </Suspense>
    </div>
  );
}
