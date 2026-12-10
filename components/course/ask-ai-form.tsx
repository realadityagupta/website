"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AiMark } from "@/components/course/ai-mark";
import { LocalTime } from "@/components/course/local-time";
import type { AskState } from "@/modules/ai/actions";
import { QUESTION_MAX } from "@/modules/ai/text";
import { canAsk, type AskUsage } from "@/modules/ai/usage";

const STARTERS = ["Explain the main idea simply", "Give me an example from this lesson", "What should I practise after this?"];

/**
 * Ask AI's composer: the question box, the "thinking" placeholder while an
 * answer is written, and the locked state once today's questions are used.
 * The conversation above it is rendered on the server (lesson-ai.tsx).
 */
export function AskAiForm({
  action,
  usage,
  hasHistory,
  latestId,
}: {
  action: (state: AskState, formData: FormData) => Promise<AskState>;
  usage: AskUsage;
  hasHistory: boolean;
  latestId: string | null;
}) {
  // Controlled, so a failed question (AI busy) stays in the box to retry; cleared once answered.
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [state, formAction, pending] = useActionState(async (previous: AskState, formData: FormData) => {
    setAsked(String(formData.get("question") ?? ""));
    const result = await action(previous, formData);
    if (result.ok) setQuestion("");
    return result;
  }, {});
  const formRef = useRef<HTMLFormElement>(null);
  const firstLatest = useRef(latestId);

  // A new answer arrived (the action refreshed the page): bring it into view.
  useEffect(() => {
    if (latestId && latestId !== firstLatest.current) {
      document.getElementById("ask-latest")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      firstLatest.current = latestId;
    }
  }, [latestId]);

  if (!canAsk(usage)) {
    return (
      <div role="status" className="mt-6 flex items-start gap-3 rounded-[10px] border border-border p-4">
        <AiMark size="sm" className="mt-0.5 opacity-60" />
        <div className="text-caption">
          {usage.siteLimited ? (
            <p className="text-foreground">Ask AI is resting until tomorrow. The whole site has used today&apos;s free allowance.</p>
          ) : (
            <>
              <p className="text-foreground">You&apos;ve used today&apos;s {usage.limit} questions.</p>
              <p className="mt-1 text-muted-foreground">
                {usage.nextAt ? (
                  <>
                    Your next one is available at <LocalTime iso={usage.nextAt} format="time" fallback="later today" className="text-foreground" />.{" "}
                  </>
                ) : null}
                Meanwhile, the Summary above covers the key points.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  const trimmed = question.trim().length;
  return (
    <div className="mt-6">
      {pending && (
        <div className="mb-6 grid gap-4" aria-live="polite">
          <p className="ml-auto max-w-[85%] rounded-[10px] bg-muted px-4 py-3 text-body break-words whitespace-pre-wrap">{asked}</p>
          <div className="flex items-start gap-3">
            <AiMark thinking />
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-caption font-medium">
                AI Assistant <ThinkingLabel />
              </p>
              <div aria-hidden="true" className="mt-3 grid gap-2">
                {["w-11/12", "w-4/5", "w-3/5"].map((width) => (
                  <span
                    key={width}
                    className={`block h-2.5 rounded-full bg-linear-to-r from-muted via-signal/25 to-muted bg-size-[200%_100%] animate-shimmer ${width}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!hasHistory && !pending && (
        <div className="mb-4 flex flex-wrap gap-2" aria-label="Example questions">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              // Fills the box only: sending is always the learner's choice, so a chip never spends a question.
              onClick={() => setQuestion(starter)}
              className="rounded-full border border-border px-3.5 py-1.5 text-caption text-muted-foreground transition-colors hover:border-input hover:text-foreground"
            >
              {starter}
            </button>
          ))}
        </div>
      )}

      <form ref={formRef} action={formAction}>
        <label htmlFor="ai-question" className="sr-only">
          Your question about this lesson
        </label>
        <div className="flex items-end gap-2 rounded-[22px] border border-input bg-card/75 p-1.5 pl-4 transition-colors focus-within:border-signal">
          <textarea
            id="ai-question"
            name="question"
            rows={1}
            maxLength={QUESTION_MAX}
            required
            value={question}
            disabled={pending}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter is a new line. Not while composing (IME).
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                if (trimmed >= 3 && !pending) formRef.current?.requestSubmit();
              }
            }}
            placeholder="Ask about this lesson…"
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? "ai-question-error" : "ai-question-hint"}
            className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-2 text-body outline-none [field-sizing:content] placeholder:text-muted-foreground disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={pending || trimmed < 3}
            aria-label={pending ? "Sending" : "Send question"}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-35"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.8]">
              <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
            </svg>
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 px-4 text-micro text-muted-foreground">
          <p id="ai-question-hint" className="hidden sm:block">
            Enter to send · Shift+Enter for a new line
          </p>
          {question.length >= QUESTION_MAX - 100 && (
            <p className={question.length >= QUESTION_MAX ? "ml-auto text-warning tabular-nums" : "ml-auto tabular-nums"}>
              {question.length}/{QUESTION_MAX}
            </p>
          )}
        </div>
        {state.error && !pending && (
          <p id="ai-question-error" role="alert" className="mt-2 px-4 text-caption text-destructive">
            {state.error}
          </p>
        )}
      </form>
    </div>
  );
}

/** "Reading the lesson…" then "Writing an answer…", so a slow free tier still feels alive. */
function ThinkingLabel() {
  const [writing, setWriting] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWriting(true), 2500);
    return () => clearTimeout(timer);
  }, []);
  return <span className="font-normal text-muted-foreground">· {writing ? "Writing an answer…" : "Reading the lesson…"}</span>;
}
