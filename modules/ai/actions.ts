"use server";

import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db/client";
import { aiQuestions, lessonAi, lessons } from "@/db/schema";
import { aiConfigured, aiErrorMessage, AiError, generateText, redactedError } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth/admin";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getAskUsage, getRecentExchanges } from "@/modules/ai/queries";
import { generateLessonSummary } from "@/modules/ai/summary";
import {
  ASK_TRANSCRIPT_MAX,
  askPrompt,
  cleanOutput,
  QUESTION_MAX,
  TRANSCRIPT_FILE_MAX_BYTES,
  TRANSCRIPT_MAX,
  transcriptFromText,
} from "@/modules/ai/text";
import { canAsk } from "@/modules/ai/usage";
import type { FormState } from "@/modules/courses/validation";
import { getLessonAccess, getViewer } from "@/modules/learning/queries";

const lessonIdSchema = z.uuid();

/** Attempts per learner per hour, answered or not: stops hammering, not normal use. */
const BURST_LIMIT = 20;

// ---------------------------------------------------------------- admin

/**
 * Saves a lesson's transcript from a pasted text or an uploaded .vtt, .srt or
 * .txt file. Captions are stripped to plain text. Admin only.
 */
export async function saveTranscript(lessonId: string, _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  if (!lessonIdSchema.safeParse(lessonId).success) return { message: "Invalid lesson." };

  const file = formData.get("file");
  const pasted = formData.get("text");
  let raw = "";
  let source: "UPLOAD" | "PASTE" = "PASTE";
  if (file instanceof File && file.size > 0) {
    if (file.size > TRANSCRIPT_FILE_MAX_BYTES) return { errors: { file: "That file is too large (900 KB max)." } };
    if (!/\.(vtt|srt|txt)$/i.test(file.name)) return { errors: { file: "Upload a .vtt, .srt or .txt file." } };
    raw = await file.text();
    // Reject binary files renamed to .txt.
    if (/[\u0000-\u0008]/.test(raw.slice(0, 2000))) return { errors: { file: "That doesn't look like a text file." } };
    source = "UPLOAD";
  } else if (typeof pasted === "string" && pasted.trim()) {
    raw = pasted;
  } else {
    return { errors: { text: "Paste a transcript or choose a file." } };
  }

  const transcript = transcriptFromText(raw);
  if (transcript.length < 50) return { errors: { text: "That transcript is too short to summarize." } };
  if (transcript.length > TRANSCRIPT_MAX) return { errors: { text: "That transcript is too long (300,000 characters max)." } };

  const [lesson] = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.id, lessonId));
  if (!lesson) return { message: "Lesson not found." };
  const values = { transcript, transcriptSource: source, transcriptUpdatedAt: new Date() };
  await db.insert(lessonAi).values({ lessonId, ...values }).onConflictDoUpdate({ target: lessonAi.lessonId, set: values });
  refresh();
  return { ok: true, message: `Transcript saved (${transcript.length.toLocaleString("en-US")} characters).` };
}

/** Removes the transcript and summary for a lesson. Admin only. */
export async function clearLessonAi(lessonId: string): Promise<FormState> {
  await requireAdmin();
  if (!lessonIdSchema.safeParse(lessonId).success) return { message: "Invalid lesson." };
  await db.delete(lessonAi).where(eq(lessonAi.lessonId, lessonId));
  refresh();
  return { ok: true, message: "Transcript and summary removed." };
}

/** Generates (or regenerates) the cached summary. Admin only. */
export async function generateSummary(lessonId: string): Promise<FormState> {
  await requireAdmin();
  if (!lessonIdSchema.safeParse(lessonId).success) return { message: "Invalid lesson." };
  if (!aiConfigured()) return { message: "No AI key is set. Add GEMINI_API_KEY or GROQ_API_KEY to .env.local." };
  const result = await Sentry.withServerActionInstrumentation("generateSummary", { headers: await headers() }, () =>
    generateLessonSummary(lessonId),
  );
  refresh();
  return result.ok ? { ok: true, message: "Summary generated." } : { message: result.message };
}

// ---------------------------------------------------------------- learners

export type AskState = { ok?: boolean; error?: string };

/**
 * Ask AI: a signed-in learner who can watch this lesson asks one question.
 * The answer is saved privately for them and shown under the form.
 */
export async function askLessonQuestion(lessonId: string, _state: AskState, formData: FormData): Promise<AskState> {
  return Sentry.withServerActionInstrumentation("askLessonQuestion", { headers: await headers() }, async () => {
    const question = String(formData.get("question") ?? "").trim();
    if (!lessonIdSchema.safeParse(lessonId).success) return { error: "Invalid lesson." };
    if (question.length < 3) return { error: "Type a question first." };
    if (question.length > QUESTION_MAX) return { error: `Keep it under ${QUESTION_MAX} characters.` };

    const viewer = await getViewer();
    if (!viewer.user) return { error: "Sign in to ask the AI assistant." };
    // Same rule as the video: only people who can watch the lesson can ask about it.
    const lesson = await getLessonAccess(viewer, lessonId);
    if (!lesson?.access.allowed) return { error: "You don't have access to this lesson." };
    if (!aiConfigured()) return { error: "The AI assistant isn't set up yet." };

    // The quota counts answers received in the last 24 hours, so a busy or failed
    // attempt costs nothing. Enforced here, whatever the page shows.
    const burst = await rateLimit("ai-ask-burst", await clientKey(viewer.user.id), BURST_LIMIT, 60 * 60);
    if (!burst.ok) return { error: "That's a lot of questions in a short time. Please wait a few minutes." };
    const usage = await getAskUsage(viewer.user.id, viewer.isAdmin);
    if (!canAsk(usage)) {
      return {
        error: usage.siteLimited
          ? "Ask AI is resting until tomorrow: the whole site has used today's free allowance."
          : `You've used today's ${usage.limit} questions.`,
      };
    }

    // Lecture context: the full transcript when it's short enough, else the summary.
    const [row] = await db
      .select({ title: lessons.title, notes: lessons.content, transcript: lessonAi.transcript, summary: lessonAi.summary })
      .from(lessons)
      .leftJoin(lessonAi, eq(lessonAi.lessonId, lessons.id))
      .where(eq(lessons.id, lessonId));
    if (!row) return { error: "Lesson not found." };
    const transcript = row.transcript ?? "";
    const useSummary = transcript.length > ASK_TRANSCRIPT_MAX && Boolean(row.summary);
    const lecture = useSummary ? (row.summary ?? "") : transcript.slice(0, ASK_TRANSCRIPT_MAX);

    try {
      const history = await getRecentExchanges(viewer.user.id, lessonId);
      const result = await generateText({
        ...askPrompt({ lessonTitle: row.title, lecture, lectureIsSummary: useSummary, notes: row.notes, history, question }),
        maxOutputTokens: 1024,
      });
      await db.insert(aiQuestions).values({
        userId: viewer.user.id,
        lessonId,
        question,
        answer: cleanOutput(result.text),
        model: `${result.provider}:${result.model}`,
      });
      Sentry.metrics.count("ai.ask", 1, { attributes: { outcome: "ok", provider: result.provider } });
      refresh();
      return { ok: true };
    } catch (error) {
      Sentry.metrics.count("ai.ask", 1, { attributes: { outcome: error instanceof AiError ? error.kind : "error" } });
      if (!(error instanceof AiError)) {
        // Redacted: the raw error can quote the question and answer.
        const safe = redactedError(error, "Ask AI");
        console.error(`[ai] ${safe.message}`);
        Sentry.captureException(safe, { tags: { feature: "ai", step: "ask" } });
      }
      return { error: aiErrorMessage(error) };
    }
  });
}
