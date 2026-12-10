import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiError, aiErrorMessage, generateText } from "@/lib/ai";

// No real API calls: fetch is replaced, so these cost no quota and need no keys.
const options = { system: "s", prompt: "p" };
const gemini = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const groq = (text: string) => new Response(JSON.stringify({ choices: [{ message: { content: text } }] }), { status: 200 });
const status = (code: number) => new Response(JSON.stringify({ error: { message: "secret detail" } }), { status: code });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
  vi.stubEnv("GROQ_API_KEY", "test-groq-key");
  vi.stubEnv("GEMINI_MODEL", "gemini-test");
  vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-120b");
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("generateText", () => {
  it("uses Gemini first, with the key in a header and not the URL", async () => {
    fetchMock.mockResolvedValueOnce(gemini("from gemini"));
    const result = await generateText(options);
    expect(result).toEqual({ text: "from gemini", provider: "gemini", model: "gemini-test" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
    expect(String(url)).not.toContain("key=");
    expect(init.headers["x-goog-api-key"]).toBe("test-gemini-key");
  });

  it("falls back to Groq when Gemini is rate-limited", async () => {
    fetchMock.mockResolvedValueOnce(status(429)).mockResolvedValueOnce(groq("from groq"));
    const result = await generateText(options);
    expect(result.provider).toBe("groq");
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer test-groq-key");
    const body = JSON.parse(init.body);
    expect(body.reasoning_effort).toBe("low");
    expect(body.include_reasoning).toBe(false);
  });

  it("falls back on a server error, a timeout and a non-retryable error alike", async () => {
    for (const first of [Promise.resolve(status(503)), Promise.reject(Object.assign(new Error("t"), { name: "TimeoutError" })), Promise.resolve(status(400))]) {
      fetchMock.mockReset();
      fetchMock.mockReturnValueOnce(first).mockResolvedValueOnce(groq("ok"));
      expect((await generateText(options)).provider).toBe("groq");
    }
  });

  it("uses only Groq when no Gemini key is set", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    fetchMock.mockResolvedValueOnce(groq("only groq"));
    expect((await generateText(options)).provider).toBe("groq");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports busy (never the raw provider error) when both are rate-limited", async () => {
    fetchMock.mockResolvedValueOnce(status(429)).mockResolvedValueOnce(status(429));
    const error = await generateText(options).catch((e) => e);
    expect(error).toBeInstanceOf(AiError);
    expect(error.kind).toBe("busy");
    expect(aiErrorMessage(error)).toBe("AI is busy right now, please try again in a minute.");
    expect(String(error.message)).not.toContain("secret detail");
  });

  it("reports failed for non-busy errors, and not-configured without keys", async () => {
    fetchMock.mockResolvedValueOnce(status(401)).mockResolvedValueOnce(status(401));
    expect((await generateText(options).catch((e) => e)).kind).toBe("failed");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "");
    expect((await generateText(options).catch((e) => e)).kind).toBe("not-configured");
  });

  it("treats an empty Gemini reply as a failure and falls back", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ candidates: [{ finishReason: "SAFETY" }] }), { status: 200 }))
      .mockResolvedValueOnce(groq("fallback"));
    expect((await generateText(options)).text).toBe("fallback");
  });
});
