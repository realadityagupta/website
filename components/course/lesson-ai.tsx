import Link from "next/link";
import { AiMark } from "@/components/course/ai-mark";
import { AskAiForm } from "@/components/course/ask-ai-form";
import { CopyAnswer } from "@/components/course/copy-answer";
import { LessonNotes } from "@/components/course/lesson-notes";
import { LocalTime } from "@/components/course/local-time";
import { Badge } from "@/components/ui/badge";
import { aiConfigured } from "@/lib/ai";
import { cn } from "@/lib/utils";
import { askLessonQuestion } from "@/modules/ai/actions";
import { getAskHistory, getAskUsage, getLessonSummary } from "@/modules/ai/queries";
import type { AskUsage } from "@/modules/ai/usage";
import { getViewer } from "@/modules/learning/queries";

/** Exchanges shown before "Show earlier". */
const VISIBLE = 3;

/**
 * The lesson's AI summary and the learner's private Ask AI panel. Render it
 * only when the viewer may watch the lesson: the summary describes paid content.
 */
export async function LessonAiSection({ lessonId }: { lessonId: string }) {
  const viewer = await getViewer();
  const [summary, history, usage] = await Promise.all([
    getLessonSummary(lessonId),
    viewer.user ? getAskHistory(viewer.user.id, lessonId) : Promise.resolve([]),
    viewer.user ? getAskUsage(viewer.user.id, viewer.isAdmin) : Promise.resolve(null),
  ]);
  const conversation = [...history].reverse(); // oldest first, like a chat
  const earlier = conversation.slice(0, Math.max(0, conversation.length - VISIBLE));
  const recent = conversation.slice(-VISIBLE);
  const latestId = recent.at(-1)?.id ?? null;

  return (
    <>
      <SummarySection summary={summary} />

      {aiConfigured() && (
        <section className="mt-10 border-t border-border pt-8" aria-labelledby="ask-heading">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
            <div className="flex items-start gap-3">
              <AiMark className="mt-0.5" />
              <div>
                <h2 id="ask-heading" className="text-heading">
                  Ask AI
                </h2>
                <p className="mt-1 text-caption text-muted-foreground">Answers from this lesson · private to you</p>
              </div>
            </div>
            {usage && <UsageMeter usage={usage} />}
          </div>

          {conversation.length > 0 && (
            <div className="mt-8 grid gap-8">
              {earlier.length > 0 && (
                <details className="group">
                  <summary className="cursor-pointer list-none text-center text-caption text-muted-foreground hover:text-foreground">
                    <span className="group-open:hidden">Show earlier ({earlier.length})</span>
                    <span className="hidden group-open:inline">Hide earlier</span>
                  </summary>
                  <ol className="mt-8 grid gap-8">
                    {earlier.map((item) => (
                      <Exchange key={item.id} item={item} />
                    ))}
                  </ol>
                </details>
              )}
              <ol className="grid gap-8" aria-label="Your questions and answers">
                {recent.map((item) => (
                  <Exchange key={item.id} item={item} latest={item.id === latestId} />
                ))}
              </ol>
            </div>
          )}

          {viewer.user && usage ? (
            <AskAiForm action={askLessonQuestion.bind(null, lessonId)} usage={usage} hasHistory={conversation.length > 0} latestId={latestId} />
          ) : (
            <p className="mt-6 text-body text-muted-foreground">
              <Link href="/auth/sign-in" className="text-foreground underline decoration-signal underline-offset-4">
                Sign in
              </Link>{" "}
              to ask the AI assistant about this lesson.
            </p>
          )}
        </section>
      )}
    </>
  );
}

type Item = Awaited<ReturnType<typeof getAskHistory>>[number];

/** One question and its answer: the question on the right, the assistant on the left. */
function Exchange({ item, latest = false }: { item: Item; latest?: boolean }) {
  return (
    <li id={latest ? "ask-latest" : undefined} className={cn("grid scroll-mt-24 gap-4", latest && "animate-rise")}>
      <div className="ml-auto max-w-[85%]">
        <p className="rounded-[10px] bg-muted px-4 py-3 text-body break-words whitespace-pre-wrap">{item.question}</p>
        <p className="mt-1.5 text-right text-micro text-muted-foreground">
          You · <LocalTime iso={item.createdAt.toISOString()} format="datetime" />
        </p>
      </div>
      <div className="flex items-start gap-3">
        <AiMark size="sm" className="mt-1" />
        <div className="min-w-0 flex-1">
          <p className="text-caption font-medium">AI Assistant</p>
          <div className="[&>.lesson-notes>*:first-child]:mt-2">
            <LessonNotes markdown={item.answer} noImages />
          </div>
          <div className="-ml-2">
            <CopyAnswer text={item.answer} />
          </div>
        </div>
      </div>
    </li>
  );
}

/** "7 of 10 left", a segmented meter, and an explainer behind the ⓘ. */
function UsageMeter({ usage }: { usage: AskUsage }) {
  const low = !usage.unlimited && usage.remaining <= 2;
  const segments = Math.min(usage.limit, 12);
  const filled = usage.unlimited ? segments : Math.round((usage.remaining / usage.limit) * segments);
  return (
    <div className="relative flex items-center gap-3">
      <div className="text-right">
        <p className={cn("text-caption tabular-nums", low && usage.remaining > 0 ? "text-warning" : "text-foreground")}>
          {usage.unlimited ? "Unlimited (admin)" : `${usage.remaining} of ${usage.limit} left`}
        </p>
        <div className="mt-1.5 flex justify-end gap-0.5" aria-hidden="true">
          {Array.from({ length: segments }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-1 w-2.5 rounded-full",
                index < filled ? (low ? "bg-warning" : "bg-signal") : "bg-muted",
              )}
            />
          ))}
        </div>
      </div>
      <details className="group">
        <summary
          aria-label="How Ask AI limits work"
          className="grid size-7 cursor-pointer list-none place-items-center rounded-full border border-border text-micro text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"
        >
          i
        </summary>
        <div className="absolute top-full right-0 z-20 mt-2 w-72 rounded-[10px] border border-border bg-popover p-4 text-caption text-popover-foreground shadow-lg">
          <ul className="grid gap-2 text-muted-foreground">
            <li>Each answer uses one question. You get {usage.limit} every 24 hours.</li>
            <li>A question frees up 24 hours after you asked it.</li>
            <li>If the AI is busy or fails, it doesn&apos;t count.</li>
            <li>Your questions and answers are private to you.</li>
          </ul>
        </div>
      </details>
    </div>
  );
}

/** The cached summary: the overview up front, the rest one click away. */
function SummarySection({ summary }: { summary: { summary: string; updatedAt: Date | null } | null }) {
  // The prompt asks for Overview / Key Points / Key Takeaways headings. Split
  // after the overview; if the model skipped the headings, show it all.
  const text = summary?.summary ?? "";
  const split = text.search(/^###\s*Key Points/im);
  const overview = split > 0 ? text.slice(0, split).trim() : text;
  const rest = split > 0 ? text.slice(split).trim() : "";

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="summary-heading">
      <div className="flex flex-wrap items-center gap-3">
        <AiMark size="sm" />
        <h2 id="summary-heading" className="text-heading">
          Summary
        </h2>
        {summary && <Badge tone="signal">AI-generated</Badge>}
      </div>
      {summary ? (
        <>
          <LessonNotes markdown={overview} noImages />
          {rest && (
            <details className="group">
              <summary className="cursor-pointer list-none text-caption font-medium text-foreground underline decoration-signal underline-offset-4 [&::-webkit-details-marker]:hidden">
                <span className="group-open:hidden">Show key points and takeaways</span>
                <span className="hidden group-open:inline">Show less</span>
              </summary>
              <LessonNotes markdown={rest} noImages />
            </details>
          )}
          <p className="mt-4 text-micro text-muted-foreground">
            Generated from the lesson transcript
            {summary.updatedAt ? (
              <>
                {" "}
                on <LocalTime iso={summary.updatedAt.toISOString()} format="date" />
              </>
            ) : null}{" "}
            · AI can make mistakes
          </p>
        </>
      ) : (
        <p className="mt-3 text-body text-muted-foreground">Summary not available for this lesson yet.</p>
      )}
    </section>
  );
}
