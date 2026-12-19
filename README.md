# Meridian

An online course platform for in-depth programming courses. Visitors can watch free preview lessons, then buy a single course, subscribe to All-Access monthly, or buy Lifetime access.

> "Meridian" is a placeholder brand name. Change it in `lib/site.ts`.

## Features

- **Courses and lessons**: video lessons with written notes and code highlighting. Free previews need no account.
- **Sign-in**: Google or GitHub only, through Neon Auth. There are no passwords.
- **Payments**: Polar is the merchant of record, selling single courses, All-Access (monthly) and Lifetime.
- **Progress tracking**: the player saves the playback position, and lessons can be marked complete.
- **Ask AI**: a lesson assistant using Google Gemini, with Groq as the fallback. It has daily limits per user and for the whole site.
- **Admin area** (`/admin`): edit courses and lessons, upload videos and thumbnails to ImageKit, and set plan prices.
- **Monitoring**: Sentry for errors, logs, the cron monitor, and session replays recorded only when an error happens.
- **Legal pages**: Terms, Privacy and Refunds, written for India (see `LEGAL_REVIEW.md`).
- **Contact page** (`/contact`).
- **Sentry test page** (`/sentry-test`): open to everyone in development, admins only in production.

## Tech stack

| Area | Tool |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | Neon Postgres with Drizzle ORM |
| Auth | Neon Auth (Better Auth) |
| Payments | Polar |
| Video and images | ImageKit |
| AI | Gemini and Groq (free tiers) |
| Monitoring | Sentry |
| Tests | Vitest (unit), Playwright (end-to-end) |

## Getting started

Requirements: Node.js 20.9 or newer, and accounts on Neon, ImageKit and Polar (use the sandbox). Sentry and the AI keys are optional.

```bash
npm install
cp .env.example .env.local   # then fill in the values; each one is explained in the file
npm run db:migrate           # create the database tables
npm run dev                  # http://localhost:3000
```

To open `/admin`, add your email to `ADMIN_EMAILS` and sign in with Google or GitHub using that email.

## Site settings

Most launch settings are in `lib/site.ts`:

- `site.name`: the brand name, which is a placeholder for now
- the legal details (`email`, `grievanceOfficer`, `jurisdiction` and others) used on the legal pages. `email` is the inbox for support, refunds and privacy requests.
- `instructor`: your name, a one-line bio and a photo path. While it is `null`, course pages don't show the instructor block.
- `refundGuarantee`: text such as "30-day money-back guarantee". While it is `null`, nothing is shown, because the refund policy isn't decided yet.

Testimonials are in `content/testimonials`. The Reviews section and its nav link appear only when that list has entries.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Make a production build, then run it |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests |
| `npm run test:e2e` | Run the Playwright tests. They create and delete data, so set `TEST_DATABASE_URL` to a separate Neon branch |
| `npm run db:generate` | Make a migration after you change `db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run media:prune` | Delete ImageKit files that no course or lesson uses |
| `npm run ai:transcribe` | Transcribe a lesson video with Groq Whisper |

## Project structure

```
app/          Pages and API routes (courses, lessons, checkout, account, admin, webhooks, cron)
components/   UI, grouped by area (landing, course, admin, payments, ui, ...)
modules/      Business logic: access, account, ai, courses, learning, media, payments
lib/          Shared helpers: auth, site config (lib/site.ts), Polar and ImageKit clients, rate limits
db/           Drizzle schema and migrations
content/      Landing page text, legal text, testimonials
tests/        unit/ (Vitest) and e2e/ (Playwright)
scripts/      Maintenance scripts
```

## CI

`.github/workflows/security.yml` runs on every pull request. It runs lint, a production build, `npm audit` (high severity and above) and a gitleaks secret scan. The build needs a `DATABASE_URL` repository secret because it prerenders the catalog. A read-only Neon branch is enough.

## Deployment

The app is set up for **Vercel**. `vercel.json` runs a cron job once a day (midnight UTC) at `/api/cron/polar`, because the free Hobby plan allows only daily cron jobs. The job retries queued Polar calls and reconciles subscriptions. On Vercel Pro, change it to every 15 minutes (`*/15 * * * *`) in both `vercel.json` and `app/api/cron/polar/route.ts`.

1. Import the GitHub repository into Vercel.
2. Add every variable from `.env.example` for the Production environment. `DATABASE_URL` and `IMAGEKIT_URL_ENDPOINT` are also needed at build time. Use new values for `NEON_AUTH_COOKIE_SECRET` and `CRON_SECRET` (`openssl rand -base64 32`).
3. Run `npm run db:migrate` against the production database.
4. In Neon Auth, add your domain as a trusted domain. In the Google and GitHub OAuth apps, set the callback URLs (see `.env.example`).
5. Create the Polar webhook at `https://<your-domain>/api/webhooks/polar` (API version 2026-10).

**Plan note:** Vercel's free Hobby plan is non-commercial and allows only daily cron jobs. Selling courses needs Vercel Pro, or another host. On a host without cron, use a free scheduler such as cron-job.org. Have it call `/api/cron/polar` every 15 minutes with the header `Authorization: Bearer <CRON_SECRET>`.

### Going live with real payments

- Set `POLAR_SERVER=production`, along with the production `POLAR_ACCESS_TOKEN` and `POLAR_WEBHOOK_SECRET`. Keep `.env.local` on sandbox.
- Use a separate production database. Sandbox Polar product IDs don't work in production. After switching, re-save each paid course and plan in `/admin`, which creates their products in your live Polar organization.
- Test with one real low-price purchase and a refund.

## Other docs

- `Plan.md`: architecture, decisions and build phases
- `AI_FEATURES.md`: how Ask AI and transcription work, and their limits
- `LEGAL_REVIEW.md`: notes on the legal pages and what to do before launch
- `design/`: design system and course catalog
