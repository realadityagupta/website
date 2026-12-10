import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, eq, isNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { lessonAi, lessons } from "@/db/schema";
import { AiError, generateText, redactedError } from "@/lib/ai";
import { chunkNotesPrompt, chunkText, cleanOutput, summaryPrompt, TRANSCRIPT_MAX } from "@/modules/ai/text";

/** A generation older than this is assumed dead (a crashed or timed-out run), so a new one may start. */
const STALE_MINUTES = 10;

export type SummaryResult = { ok: true } | { ok: false; message: string };

/**
 * Generates and caches a lesson's summary from its saved transcript. Admin
 * only (the caller checks). Short transcripts are summarized in one call;
 * long ones in chunks, then the chunk notes are summarized. A database lock
 * stops two clicks from spending the free quota twice.
 */
export async function generateLessonSummary(lessonId: string): Promise<SummaryResult> {
  const [lesson] = await db.select({ title: lessons.title }).from(lessons).where(eq(lessons.id, lessonId));
  if (!lesson) return { ok: false, message: "Lesson not found." };

  // Take the lock: only if not already processing, or the last run went stale.
  const [locked] = await db
    .update(lessonAi)
    .set({ summaryStatus: "PROCESSING", processingStartedAt: new Date(), summaryError: null })
    .where(
      and(
        eq(lessonAi.lessonId, lessonId),
        or(
          ne(lessonAi.summaryStatus, "PROCESSING"),
          isNull(lessonAi.processingStartedAt),
          lt(lessonAi.processingStartedAt, sql`now() - make_interval(mins => ${STALE_MINUTES})`),
        ),
      ),
    )
    .returning({ transcript: lessonAi.transcript });
  if (!locked) {
    const [row] = await db.select({ status: lessonAi.summaryStatus }).from(lessonAi).where(eq(lessonAi.lessonId, lessonId));
    return { ok: false, message: row ? "A summary is already being generated. Refresh in a minute." : "Add a transcript first." };
  }

  const transcript = locked.transcript.slice(0, TRANSCRIPT_MAX);
  if (!transcript.trim()) {
    await finish(lessonId, { summaryStatus: "FAILED", summaryError: "No transcript. Add one first." });
    return { ok: false, message: "Add a transcript first." };
  }

  try {
    const chunks = chunkText(transcript);
    let source = transcript;
    let model = "";
    if (chunks.length > 1) {
      // One call at a time: free tiers limit requests per minute.
      const notes: string[] = [];
      for (const [index, chunk] of chunks.entries()) {
        const result = await generateText({ ...chunkNotesPrompt(lesson.title, chunk, index + 1, chunks.length), maxOutputTokens: 1024 });
        notes.push(`Part ${index + 1}:\n${cleanOutput(result.text)}`);
      }
      source = notes.join("\n\n");
    }
    const result = await generateText({ ...summaryPrompt(lesson.title, source, chunks.length > 1), maxOutputTokens: 1536 });
    model = `${result.provider}:${result.model}`;
    await finish(lessonId, {
      summary: cleanOutput(result.text),
      summaryStatus: "DONE",
      summaryModel: model,
      summaryUpdatedAt: new Date(),
      summaryError: null,
    });
    Sentry.metrics.count("ai.summary", 1, { attributes: { outcome: "ok", chunks: chunks.length } });
    return { ok: true };
  } catch (error) {
    const busy = error instanceof AiError && error.kind === "busy";
    const message = busy
      ? "The free AI providers are busy or out of quota. Try again in a minute."
      : error instanceof AiError && error.kind === "not-configured"
        ? "No AI key is set. Add GEMINI_API_KEY or GROQ_API_KEY."
        : "The summary couldn't be generated. Try again.";
    // Keep the previous summary, if any: a failed regeneration shouldn't erase it.
    await finish(lessonId, { summaryStatus: "FAILED", summaryError: message });
    Sentry.metrics.count("ai.summary", 1, { attributes: { outcome: busy ? "busy" : "error" } });
    // Redacted: a database error would quote the transcript or summary.
    if (!(error instanceof AiError)) Sentry.captureException(redactedError(error, "Summary"), { tags: { feature: "ai", step: "summary" } });
    return { ok: false, message };
  }
}

async function finish(lessonId: string, values: Partial<typeof lessonAi.$inferInsert>) {
  await db
    .update(lessonAi)
    .set({ ...values, processingStartedAt: null })
    .where(eq(lessonAi.lessonId, lessonId));
}
