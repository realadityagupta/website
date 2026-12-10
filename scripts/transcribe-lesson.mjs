// Transcribes a lesson's video with Groq Whisper (free tier) and saves the
// transcript for its AI summary. Runs on your computer, not on Vercel, because
// it needs ffmpeg and can take a few minutes for a long lesson.
//
//   npm run ai:transcribe -- <lesson-id>                 transcribe and save
//   npm run ai:transcribe -- <lesson-id> --force         replace an existing transcript
//   npm run ai:transcribe -- <lesson-id> --language=en   hint the spoken language
//
// The lesson ID is shown in the admin lesson editor (AI Summary card).
// Needs: ffmpeg on your PATH (macOS: brew install ffmpeg), and in .env.local
// DATABASE_URL, GROQ_API_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT.
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { neon } from "@neondatabase/serverless";

const run = promisify(execFile);
const TRANSCRIPT_MAX = 300_000; // matches modules/ai/text.ts
const SEGMENT_SECONDS = 600; // 10 minutes of 16 kHz mono FLAC is ~10 MB, under Groq's 25 MB free limit
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const args = process.argv.slice(2);
const lessonId = args.find((arg) => !arg.startsWith("--"));
const force = args.includes("--force");
const language = args.find((arg) => arg.startsWith("--language="))?.split("=")[1];

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

if (!lessonId || !UUID.test(lessonId)) fail("Pass the lesson ID: npm run ai:transcribe -- <lesson-id>");
if (language && !/^[a-z]{2}$/.test(language)) fail("--language must be a two-letter code, e.g. --language=en");
const env = (name) => process.env[name]?.trim() || "";
for (const name of ["DATABASE_URL", "GROQ_API_KEY", "IMAGEKIT_PRIVATE_KEY", "IMAGEKIT_URL_ENDPOINT"]) {
  if (!env(name)) fail(`${name} is not set. Add it to .env.local (see AI_FEATURES.md).`);
}
const model = env("GROQ_WHISPER_MODEL") || "whisper-large-v3-turbo";

try {
  await run("ffmpeg", ["-version"]);
} catch {
  fail("ffmpeg isn't installed or isn't on your PATH. macOS: brew install ffmpeg");
}

const sql = neon(env("DATABASE_URL"));
const [lesson] = await sql`
  select l.title, m.url, m.duration_seconds,
    (select length(transcript) from lesson_ai a where a.lesson_id = l.id) as existing
  from lessons l
  left join media_assets m on m.id = l.video_asset_id
  where l.id = ${lessonId}`;
if (!lesson) fail("No lesson with that ID.");
if (!lesson.url) fail(`"${lesson.title}" has no video yet. Upload one in the admin first.`);
if (lesson.existing && !force) fail(`"${lesson.title}" already has a transcript. Re-run with --force to replace it.`);

/** A signed URL for the private video, valid for an hour (same scheme as lib/media/imagekit.ts). */
function signedUrl(url) {
  const endpoint = env("IMAGEKIT_URL_ENDPOINT").replace(/\/+$/, "");
  const expire = Math.floor(Date.now() / 1000) + 3600;
  const path = url.startsWith(`${endpoint}/`) ? url.slice(endpoint.length + 1) : url;
  const signature = createHmac("sha1", env("IMAGEKIT_PRIVATE_KEY")).update(`${path}${expire}`).digest("hex");
  return `${url}${url.includes("?") ? "&" : "?"}ik-t=${expire}&ik-s=${signature}`;
}

async function transcribe(file, name) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const form = new FormData();
    form.append("file", new Blob([await readFile(file)], { type: "audio/flac" }), name);
    form.append("model", model);
    form.append("response_format", "json");
    form.append("temperature", "0");
    if (language) form.append("language", language);
    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("GROQ_API_KEY")}` },
      body: form,
      signal: AbortSignal.timeout(180_000),
    });
    if (response.ok) return ((await response.json()).text ?? "").trim();
    // Free tier: 20 requests a minute and 2 hours of audio an hour. Wait and retry.
    if ((response.status === 429 || response.status >= 500) && attempt < 4) {
      const wait = Math.min(Number(response.headers.get("retry-after")) || 30, 300);
      console.log(`  Groq is busy (HTTP ${response.status}); retrying in ${wait}s…`);
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      continue;
    }
    // Never print the response body: it isn't needed and can be large.
    fail(`Groq Whisper returned HTTP ${response.status}. Check GROQ_API_KEY and GROQ_WHISPER_MODEL.`);
  }
  fail("Groq stayed busy. Try again later.");
}

const work = await mkdtemp(join(tmpdir(), "lesson-audio-"));
try {
  const minutes = lesson.duration_seconds ? ` (~${Math.round(lesson.duration_seconds / 60)} min)` : "";
  console.log(`Transcribing "${lesson.title}"${minutes} with ${model}.`);
  console.log("1/3 Extracting audio with ffmpeg…");
  // No shell: arguments are passed as an array, so nothing in them is interpreted.
  // "-map 0:a:0" takes only the first audio track; touching the video stream can
  // fail on some MP4s and isn't needed.
  try {
    await run("ffmpeg", [
      "-hide_banner", "-loglevel", "error",
      "-i", signedUrl(lesson.url),
      "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000", "-c:a", "flac",
      "-f", "segment", "-segment_time", String(SEGMENT_SECONDS),
      join(work, "part-%03d.flac"),
    ], { maxBuffer: 10 * 1024 * 1024 });
  } catch {
    fail("ffmpeg couldn't extract the audio. Does the video have a sound track, and is ImageKit reachable?");
  }

  const parts = (await readdir(work)).filter((name) => name.endsWith(".flac")).sort();
  if (parts.length === 0) fail("ffmpeg produced no audio. Does the video have a sound track?");
  console.log(`2/3 Sending ${parts.length} part(s) to Groq Whisper…`);
  const texts = [];
  for (const [index, name] of parts.entries()) {
    texts.push(await transcribe(join(work, name), name));
    console.log(`  part ${index + 1}/${parts.length} done`);
  }

  const transcript = texts
    .join(" ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, TRANSCRIPT_MAX);
  if (transcript.length < 50) fail("The transcript came back (nearly) empty. Is there speech in the video?");

  console.log("3/3 Saving…");
  await sql`
    insert into lesson_ai (lesson_id, transcript, transcript_source, transcript_updated_at)
    values (${lessonId}, ${transcript}, 'WHISPER', now())
    on conflict (lesson_id) do update set
      transcript = excluded.transcript,
      transcript_source = excluded.transcript_source,
      transcript_updated_at = excluded.transcript_updated_at`;
  console.log(`\n✓ Saved ${transcript.length.toLocaleString("en-US")} characters. Next: open the lesson in the admin and click Generate Summary.`);
} finally {
  await rm(work, { recursive: true, force: true });
}
