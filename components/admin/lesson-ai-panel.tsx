import { ClearLessonAiButton, GenerateSummaryButton, TranscriptForm } from "@/components/admin/lesson-ai-forms";
import { LessonNotes } from "@/components/course/lesson-notes";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/field";
import { aiConfigured } from "@/lib/ai";
import { clearLessonAi, generateSummary, saveTranscript } from "@/modules/ai/actions";
import { getLessonAi } from "@/modules/ai/queries";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const sourceLabel = { UPLOAD: "uploaded file", PASTE: "pasted text", WHISPER: "Whisper transcription" } as const;

/** Admin: the lesson's transcript and AI summary (AI_FEATURES.md). */
export async function LessonAiPanel({ lessonId }: { lessonId: string }) {
  const ai = await getLessonAi(lessonId);
  const configured = aiConfigured();
  const hasTranscript = Boolean(ai?.transcript);
  const status = ai?.summaryStatus ?? "NONE";
  const outdated =
    ai?.summary && ai.transcriptUpdatedAt && ai.summaryUpdatedAt && ai.transcriptUpdatedAt > ai.summaryUpdatedAt;

  return (
    <Card>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-caption font-medium">AI Summary</h2>
        <Badge tone={status === "DONE" ? "signal" : status === "FAILED" ? "outline" : "muted"}>
          {{ NONE: "No summary", PROCESSING: "Generating", DONE: "Summary ready", FAILED: "Last attempt failed" }[status]}
        </Badge>
      </div>
      <p className="mb-5 text-micro text-muted-foreground">
        Learners who can watch this lesson see the summary. It&apos;s generated once from the transcript and cached.
      </p>

      {!configured && (
        <p className="mb-5 rounded-[10px] border border-signal/40 p-3 text-micro text-muted-foreground">
          No AI key is set. Add GEMINI_API_KEY (and GROQ_API_KEY as a fallback) to .env.local. See AI_FEATURES.md.
        </p>
      )}

      <dl className="mb-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-micro">
        <dt className="text-muted-foreground">Transcript</dt>
        <dd>
          {hasTranscript && ai
            ? `${ai.transcript.length.toLocaleString("en-US")} characters, from ${ai.transcriptSource ? sourceLabel[ai.transcriptSource] : "unknown"}${
                ai.transcriptUpdatedAt ? `, ${dateFormat.format(ai.transcriptUpdatedAt)}` : ""
              }`
            : "None yet"}
        </dd>
        {ai?.summaryUpdatedAt && (
          <>
            <dt className="text-muted-foreground">Summary</dt>
            <dd>
              {dateFormat.format(ai.summaryUpdatedAt)}
              {ai.summaryModel ? ` · ${ai.summaryModel}` : ""}
            </dd>
          </>
        )}
      </dl>

      {ai?.summaryError && <p className="mb-4 text-micro text-destructive">{ai.summaryError}</p>}
      {outdated && <p className="mb-4 text-micro text-muted-foreground">The transcript changed after this summary was made. Regenerate it.</p>}

      {hasTranscript && configured && (
        <div className="mb-6">
          <GenerateSummaryButton
            action={generateSummary.bind(null, lessonId)}
            label={ai?.summary ? "Regenerate Summary" : "Generate Summary"}
          />
        </div>
      )}

      {ai?.summary && (
        <details className="mb-6 rounded-[10px] border border-border p-4">
          <summary className="cursor-pointer text-caption font-medium">Preview the summary</summary>
          <div className="text-caption">
            <LessonNotes markdown={ai.summary} />
          </div>
        </details>
      )}

      <TranscriptForm action={saveTranscript.bind(null, lessonId)} />

      <details className="mt-5 text-micro text-muted-foreground">
        <summary className="cursor-pointer">No captions? Transcribe the video for free</summary>
        <p className="mt-2">
          On your computer (needs ffmpeg and GROQ_API_KEY), run:
          <code className="mt-2 block rounded-md bg-muted px-2 py-1.5 font-mono break-all text-foreground">
            npm run ai:transcribe -- {lessonId}
          </code>
        </p>
      </details>

      {ai && (
        <div className="mt-4 border-t border-border pt-3">
          <ClearLessonAiButton action={clearLessonAi.bind(null, lessonId)} />
        </div>
      )}
    </Card>
  );
}
