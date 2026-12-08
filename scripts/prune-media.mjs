// Finds ImageKit files that no course or lesson uses any more, and optionally
// deletes them. A dry run by default: nothing is deleted without --apply.
//
//   npm run media:prune                    list files unused for 7+ days
//   npm run media:prune -- --days=30       change the grace period
//   npm run media:prune -- --apply         delete them from ImageKit and the database
//
// Only files recorded in media_assets are considered. An upload that failed
// before it was recorded never reaches the database; find those in ImageKit's
// media library under /courses/.
import { neon } from "@neondatabase/serverless";

const apply = process.argv.includes("--apply");
const days = Number(process.argv.find((arg) => arg.startsWith("--days="))?.split("=")[1] ?? 7);
const { DATABASE_URL, IMAGEKIT_PRIVATE_KEY } = process.env;
if (!DATABASE_URL || !IMAGEKIT_PRIVATE_KEY) {
  console.error("DATABASE_URL and IMAGEKIT_PRIVATE_KEY are required (run with --env-file=.env.local).");
  process.exit(1);
}
if (!Number.isFinite(days) || days < 1) {
  console.error("--days must be at least 1.");
  process.exit(1);
}

const sql = neon(DATABASE_URL);
const orphans = await sql`
  select m.id, m.imagekit_file_id, m.file_path, m.size_bytes, m.created_at
  from media_assets m
  where m.created_at < now() - make_interval(days => ${days})
    and not exists (select 1 from courses c where c.thumbnail_asset_id = m.id)
    and not exists (select 1 from lessons l where l.video_asset_id = m.id)
  order by m.created_at`;

const megabytes = (bytes) => (bytes / (1024 * 1024)).toFixed(1);
const total = orphans.reduce((sum, file) => sum + Number(file.size_bytes), 0);
console.log(`${orphans.length} unused file(s) older than ${days} day(s), ${megabytes(total)} MB.`);
for (const file of orphans) console.log(`  ${file.file_path}  (${megabytes(Number(file.size_bytes))} MB)`);

if (!apply) {
  if (orphans.length) console.log("\nDry run. Re-run with --apply to delete these.");
  process.exit(0);
}

const auth = `Basic ${Buffer.from(`${IMAGEKIT_PRIVATE_KEY}:`).toString("base64")}`;
let deleted = 0;
for (const file of orphans) {
  const response = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(file.imagekit_file_id)}`, {
    method: "DELETE",
    headers: { Authorization: auth },
  });
  // 404 means it's already gone from ImageKit, so the row can go too.
  if (response.ok || response.status === 404) {
    await sql`delete from media_assets where id = ${file.id}`;
    deleted += 1;
  } else {
    console.error(`  Skipped ${file.file_path}: ImageKit answered HTTP ${response.status}.`);
  }
}
console.log(`Deleted ${deleted} of ${orphans.length}.`);
