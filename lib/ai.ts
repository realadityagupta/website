import "server-only";
import * as Sentry from "@sentry/nextjs";

// Free AI text generation (AI_FEATURES.md): Google Gemini first, Groq as the
// fallback when Gemini is rate-limited, down, slow or not configured. Server
// only: the keys never reach the browser, and callers only ever see AiError.

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const TIMEOUT_MS = 45_000;

type Provider = "gemini" | "groq";
export type GenerateOptions = { system: string; prompt: string; maxOutputTokens?: number; temperature?: number };
export type Generated = { text: string; provider: Provider; model: string };

/**
 * The only errors that leave this module. `busy` means both providers are
 * rate-limited or down (show "try again in a minute"); `not-configured` means
 * no keys are set; `failed` is anything else. Messages are safe to log, never
 * shown raw to users, and never contain keys or provider responses.
 */
export class AiError extends Error {
  constructor(
    readonly kind: "busy" | "not-configured" | "failed",
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

/** A provider call that failed. `status` is null for timeouts and network errors. */
class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

function config() {
  const env = (name: string) => process.env[name]?.trim() || null;
  return {
    gemini: { key: env("GEMINI_API_KEY"), model: env("GEMINI_MODEL") ?? "gemini-3.5-flash-lite" },
    groq: { key: env("GROQ_API_KEY"), model: env("GROQ_MODEL") ?? "openai/gpt-oss-120b" },
  };
}

/** Whether at least one provider has a key, so the AI features can be shown. */
export function aiConfigured(): boolean {
  const { gemini, groq } = config();
  return Boolean(gemini.key || groq.key);
}

/** Rate limits, server errors and timeouts: "busy, try again", not "broken". */
const isBusy = (status: number | null) => status === null || status === 408 || status === 429 || status >= 500;

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    // Timeout or network failure: the other provider may still answer.
    throw new ProviderError(error instanceof Error && error.name === "TimeoutError" ? "timed out" : "network error", null);
  }
  if (!response.ok) {
    // Read and drop the body: it can echo the request, which we never log.
    await response.text().catch(() => "");
    throw new ProviderError(`HTTP ${response.status}`, response.status);
  }
  try {
    return await response.json();
  } catch {
    throw new ProviderError("invalid JSON response", 502);
  }
}

async function callGemini(key: string, model: string, options: GenerateOptions): Promise<string> {
  // The key goes in a header, not the URL, so it never lands in request logs.
  const data = (await post(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, { "x-goog-api-key": key }, {
    systemInstruction: { parts: [{ text: options.system }] },
    contents: [{ role: "user", parts: [{ text: options.prompt }] }],
    generationConfig: { maxOutputTokens: options.maxOutputTokens ?? 2048, temperature: options.temperature ?? 0.3 },
  })) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  if (data.promptFeedback?.blockReason) throw new ProviderError(`blocked: ${data.promptFeedback.blockReason}`, 400);
  const candidate = data.candidates?.[0];
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!text) throw new ProviderError(`empty response (${candidate?.finishReason ?? "no candidate"})`, 502);
  return text;
}

async function callGroq(key: string, model: string, options: GenerateOptions): Promise<string> {
  // GPT-OSS models reason before answering: keep it short and out of the reply.
  const reasoning = model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low", include_reasoning: false } : {};
  const data = (await post(GROQ_URL, { Authorization: `Bearer ${key}` }, {
    model,
    messages: [
      { role: "system", content: options.system },
      { role: "user", content: options.prompt },
    ],
    max_completion_tokens: options.maxOutputTokens ?? 2048,
    temperature: options.temperature ?? 0.3,
    ...reasoning,
  })) as { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new ProviderError(`empty response (${data.choices?.[0]?.finish_reason ?? "no choice"})`, 502);
  return text;
}

/**
 * Generates text with Gemini, falling back to Groq if Gemini fails for any
 * reason (a rate limit or outage most often, but a bad model name too).
 * Throws AiError only. Each failure is reported to Sentry with
 * `feature: ai` (not `flow`, which the payment alert watches).
 */
export async function generateText(options: GenerateOptions): Promise<Generated> {
  const { gemini, groq } = config();
  const attempts = [
    gemini.key ? { provider: "gemini" as const, model: gemini.model, run: () => callGemini(gemini.key!, gemini.model, options) } : null,
    groq.key ? { provider: "groq" as const, model: groq.model, run: () => callGroq(groq.key!, groq.model, options) } : null,
  ].filter((attempt) => attempt !== null);
  if (attempts.length === 0) throw new AiError("not-configured", "No AI provider key is set (GEMINI_API_KEY or GROQ_API_KEY).");

  let allBusy = true;
  for (const attempt of attempts) {
    try {
      const text = await attempt.run();
      Sentry.metrics.count("ai.request", 1, { attributes: { provider: attempt.provider, outcome: "ok" } });
      return { text, provider: attempt.provider, model: attempt.model };
    } catch (error) {
      const failure = error instanceof ProviderError ? error : new ProviderError("unexpected error", 500);
      const busy = isBusy(failure.status);
      if (!busy) allBusy = false;
      Sentry.metrics.count("ai.request", 1, { attributes: { provider: attempt.provider, outcome: busy ? "busy" : "error" } });
      console.warn(`[ai] ${attempt.provider} failed: ${failure.message}`);
      // A rate limit is expected on a free tier; anything else is worth an issue.
      if (failure.status !== 429) {
        Sentry.captureException(new Error(`AI provider ${attempt.provider} failed: ${failure.message}`), {
          level: "warning",
          tags: { feature: "ai", provider: attempt.provider, status: String(failure.status ?? "none") },
          fingerprint: ["ai-provider-failed", attempt.provider, String(failure.status ?? "none")],
        });
      }
    }
  }
  throw allBusy ? new AiError("busy", "All AI providers are busy.") : new AiError("failed", "The AI request failed.");
}

/**
 * An error safe to log and send to Sentry: only its type. Database errors
 * (Drizzle "Failed query: ... params: ...") quote the values, which here
 * would be a learner's question, an answer or a transcript.
 */
export function redactedError(error: unknown, context: string): Error {
  const kind = error instanceof Error ? error.name : typeof error;
  const redacted = new Error(`${context} failed (${kind})`);
  redacted.name = "AiFeatureError";
  return redacted;
}

/** The message learners see for an AiError. Never a raw provider error. */
export function aiErrorMessage(error: unknown): string {
  if (error instanceof AiError && error.kind === "busy") return "AI is busy right now, please try again in a minute.";
  if (error instanceof AiError && error.kind === "not-configured") return "The AI assistant isn't set up yet.";
  return "Something went wrong with the AI assistant. Please try again.";
}
