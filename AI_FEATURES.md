# AI Features

Two features, both on free AI tiers only:

- **Lesson summary.** An AI summary of each lesson, generated once from its transcript and cached.
- **Ask AI.** A private panel on each lesson page where a learner asks questions about that lesson and gets answers from its content.

Only people who can watch a lesson see its summary or can ask about it. The same `decideLessonAccess` rule that protects the video applies, so the AI never reveals paid content to someone who hasn't bought it.

## 1. Get the free API keys

| Provider | Used for | Where to get a key | Card needed? |
|---|---|---|---|
| **Google Gemini** | Summaries and answers (primary) | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → **Create API key** | No |
| **Groq** | Fallback for summaries and answers, and Whisper transcription | [console.groq.com/keys](https://console.groq.com/keys) → **Create API Key** | No |

One key is enough to start. Gemini alone covers summaries and answers; Groq alone covers everything including transcription. With both, Groq takes over automatically when Gemini is rate-limited or down.

**Things to know about the free tiers**

- **Gemini:** check that the free tier is offered in your country. On the free tier, Google may use what you send to improve its products. The Privacy Policy says this (`content/legal.ts`).
- **Groq (free plan, Dec 2026):** `openai/gpt-oss-120b` allows 1,000 requests a day and **8,000 tokens a minute**. Whisper allows 25 MB per file and 8 hours of audio a day.
- **Limits change.** Check your current limits in AI Studio and the Groq console.

## 2. Environment variables

Add these to `.env.local` locally, and to Vercel → Settings → Environment Variables for production. `.env.example` has the same list.

| Variable | Default | Notes |
|---|---|---|
| `GEMINI_API_KEY` | | Server only. Never prefix it with `NEXT_PUBLIC_`. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | A stable model with a free tier. |
| `GROQ_API_KEY` | | Server only. |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | A free-plan text model. |
| `GROQ_WHISPER_MODEL` | `whisper-large-v3-turbo` | Used by the transcription script. |
| `AI_USER_DAILY_LIMIT` | `10` | Ask AI answers per learner in any 24 hours. |
| `AI_SITE_DAILY_LIMIT` | `300` | Ask AI answers for the whole site in any 24 hours. |

Without any key, learners don't see the Ask AI panel. The admin sees a note saying no key is set.

## 3. Lesson summaries

### Get a transcript
In the admin, open a lesson. The **AI Summary** card offers three ways:

1. **Upload captions:** a `.vtt`, `.srt` or `.txt` file, up to 900 KB. Timestamps, cue numbers and markup are removed.
2. **Paste** a transcript.
3. **Transcribe the video for free** on your own computer:
   ```bash
   brew install ffmpeg            # once, macOS
   npm run ai:transcribe -- <lesson-id>
   npm run ai:transcribe -- <lesson-id> --force         # replace an existing transcript
   npm run ai:transcribe -- <lesson-id> --language=en   # optional language hint
   ```
   The script (`scripts/transcribe-lesson.mjs`):
   - downloads the private video through a one-hour signed link
   - uses ffmpeg to extract 16 kHz mono FLAC audio in 10-minute parts, which keeps each part under Groq's 25 MB free limit
   - sends each part to Groq Whisper and saves the result

   It runs locally, not on Vercel, because it needs ffmpeg and can take a few minutes. The lesson ID is shown in the AI Summary card.

### Generate the summary
Click **Generate Summary**.

- A transcript up to 12,000 characters is summarized in one call.
- A longer transcript is split into 12,000-character chunks at sentence boundaries. Each chunk becomes notes, and the notes are summarized into the final summary.
- The 12,000-character chunk size keeps each call within Groq's 8,000 tokens a minute, so the fallback also works.

The summary follows your prompt: a 2–3 line overview, 5–8 key points and key takeaways, in simple language.

### Caching
- The summary is saved in the `lesson_ai` table and served from there. Page views never call the AI.
- It's only regenerated when an admin clicks **Regenerate Summary**. The card says when the transcript changed after the last summary.
- A database lock stops two clicks from generating twice. A run that crashed counts as dead after 10 minutes.
- If a regeneration fails, the previous summary stays visible.
- Lessons without a summary show "Summary not available for this lesson yet."

## 4. Ask AI
- **Who can use it:** signed-in learners who can watch the lesson.
- **Questions:** 3–500 characters.
- **What the AI gets:**
  - the lesson's transcript, or its summary if the transcript is longer than 14,000 characters
  - the lesson notes (up to 4,000 characters)
  - the learner's last 5 questions and answers on that lesson
- **Where answers go:** saved in `ai_questions` and shown only to that learner, labelled **AI Assistant**.

## 5. Protecting the free quota

**What learners see.** The Ask AI panel shows "7 of 10 left" with a small meter. It turns amber at 2 left. The ⓘ next to it explains the rules. At 0, the question box is replaced by "You've used today's 10 questions. Your next one is available at 3:40 PM", shown in the learner's own time zone.

**How it's counted** (`modules/ai/usage.ts`, unit tested in `tests/unit/ai-usage.test.ts`):

- **Only answers received count.** A busy or failed attempt costs nothing.
- **Rolling 24 hours.** Each question frees up 24 hours after it was asked, so the "next available" time is exact.
- **Counted from saved questions,** `ai_questions`, across all lessons. Indexed (migration `0005_ai_usage`).
- **Enforced on the server before any AI call,** so bypassing the page doesn't help.

| Protection | Where |
|---|---|
| Login, and access to the lesson, required | `askLessonQuestion` in `modules/ai/actions.ts` |
| `AI_USER_DAILY_LIMIT` answers per learner per 24 h (default 10; admins exempt) | `getAskUsage` + `canAsk` |
| `AI_SITE_DAILY_LIMIT` answers for the whole site per 24 h (default 300) | same; then everyone sees "Ask AI is resting until tomorrow" |
| 20 attempts per learner per hour, answered or not (stops hammering) | `lib/rate-limit.ts`, bucket `ai-ask-burst` |
| Summaries only on admin request, cached, locked | `modules/ai/summary.ts` |
| Gemini → Groq fallback, then "AI is busy right now, please try again in a minute." | `lib/ai.ts` |
| 45-second timeout per AI call; output length capped | `lib/ai.ts`, `modules/ai/text.ts` |

If two questions are sent at exactly the same moment, a learner can go 1 over the limit. The next free time accounts for it.

## 6. Security
- **Keys stay on the server:**
  - AI calls happen only in server code (`lib/ai.ts` is `server-only`).
  - Gemini's key goes in the `x-goog-api-key` header, not the URL, so it never appears in logs.
  - Provider error bodies are never logged or shown to users.
- **Untrusted text is treated as data, not instructions:**
  - Transcripts, notes and questions go inside tagged blocks, and the instructions tell the model they're data.
  - Any copies of those tags inside the text are removed, so a question can't break out of its block. Unit tests cover this.
- **Output is rendered safely:** answers and summaries are Markdown rendered by `LessonNotes`, which never renders raw HTML.
- **Inputs are checked on the server:**
  - lesson IDs must be valid UUIDs
  - questions are 3–500 characters
  - transcript files must be `.vtt`, `.srt` or `.txt`, at most 900 KB, and not binary
  - transcripts are at most 300,000 characters
- **Authorization:**
  - Transcript and summary actions call `requireAdmin()`.
  - Learner queries are always filtered by the user's own ID, so nobody can read someone else's questions.
- **The transcription script** runs ffmpeg without a shell, accepts only a UUID lesson ID, and deletes its temporary audio files when done.
- **Monitoring:** AI errors go to Sentry tagged `feature: ai`, separate from the payment alert. Rate limits (429) are expected on a free tier, so they're counted in metrics (`ai.request`, `ai.ask`, `ai.summary`) rather than raised as issues.

## 7. Test it locally
1. Add `GEMINI_API_KEY` and/or `GROQ_API_KEY` to `.env.local`, then restart `npm run dev`.
2. **Summary:**
   - As admin, open a lesson in the admin.
   - In **AI Summary**, paste a transcript (or run `npm run ai:transcribe -- <lesson-id>`) and click **Save Transcript**.
   - Click **Generate Summary**. The preview appears in the card.
   - Open the lesson page while signed in with access. The **Summary** section shows it, marked AI-generated.
3. **Ask AI:**
   - On that lesson page, type a question and click **Ask AI**. You'll see the typing indicator, then the answer labelled AI Assistant.
   - Ask about something the lesson doesn't cover. It should say so, then give a short general answer.
4. **Limits:** as a non-admin, watch the meter count down. At 0, the box is replaced by the locked message with the next free time. `tests/e2e/ask-ai.spec.ts` checks this automatically, with a fake AI key and no quota spent.
5. **Fallback:** temporarily set `GEMINI_API_KEY` to a wrong value. Answers still arrive, now from Groq. The admin card shows `groq:…` as the model.
6. **Access:** sign out, or use an account that doesn't own the course, and open a paid lesson. Neither the summary nor Ask AI is shown.
7. **Automated tests:** `npm test` covers caption parsing, chunking, the protections against prompt manipulation, and provider fallback, using a fake fetch with no keys or quota needed.
