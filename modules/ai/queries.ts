import "server-only";
import { and, asc, count, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db/client";
import { aiQuestions, lessonAi } from "@/db/schema";
import { ASK_HISTORY } from "@/modules/ai/text";
import { computeUsage, siteDailyLimit, userDailyLimit, WINDOW_MS, type AskUsage } from "@/modules/ai/usage";

/** The lesson's AI row, or defaults when nothing was saved yet. */
export async function getLessonAi(lessonId: string) {
  const [row] = await db.select().from(lessonAi).where(eq(lessonAi.lessonId, lessonId));
  return row ?? null;
}

/** For the lesson page: the summary and when it was made, never the transcript. */
export async function getLessonSummary(lessonId: string): Promise<{ summary: string; updatedAt: Date | null } | null> {
  const [row] = await db
    .select({ summary: lessonAi.summary, updatedAt: lessonAi.summaryUpdatedAt })
    .from(lessonAi)
    .where(eq(lessonAi.lessonId, lessonId));
  // A failed regeneration keeps the previous summary, which is still worth showing.
  return row?.summary ? row : null;
}

/**
 * This learner's own questions about one lesson, newest first. Always scoped
 * by user ID, so nobody can read anyone else's questions.
 */
export async function getAskHistory(userId: string, lessonId: string, limit = 20) {
  return db
    .select({ id: aiQuestions.id, question: aiQuestions.question, answer: aiQuestions.answer, createdAt: aiQuestions.createdAt })
    .from(aiQuestions)
    .where(and(eq(aiQuestions.userId, userId), eq(aiQuestions.lessonId, lessonId)))
    .orderBy(desc(aiQuestions.createdAt))
    .limit(limit);
}

/** The last few exchanges, oldest first, as context for the next answer. */
export async function getRecentExchanges(userId: string, lessonId: string) {
  const rows = await getAskHistory(userId, lessonId, ASK_HISTORY);
  return rows.reverse().map(({ question, answer }) => ({ question, answer }));
}

/**
 * How much Ask AI this learner has left: answers received in the last 24
 * hours (across all lessons), and the site-wide total for the cap.
 */
export async function getAskUsage(userId: string, isAdmin: boolean): Promise<AskUsage> {
  const limit = userDailyLimit();
  const since = new Date(Date.now() - WINDOW_MS);
  const [mine, [site]] = await Promise.all([
    db
      .select({ createdAt: aiQuestions.createdAt })
      .from(aiQuestions)
      .where(and(eq(aiQuestions.userId, userId), gt(aiQuestions.createdAt, since)))
      .orderBy(asc(aiQuestions.createdAt))
      .limit(limit + 5),
    db.select({ n: count() }).from(aiQuestions).where(gt(aiQuestions.createdAt, since)),
  ]);
  return computeUsage({
    answeredAt: mine.map((row) => row.createdAt),
    limit,
    now: new Date(),
    unlimited: isAdmin,
    siteUsed: site?.n ?? 0,
    siteLimit: siteDailyLimit(),
  });
}
