<div align="center">

# Meridian

**A course platform for in-depth programming courses.**
Watch free preview lessons, then buy one course, subscribe to All-Access, or get Lifetime access.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Postgres](https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=white)
![Polar](https://img.shields.io/badge/Payments-Polar-blue)

</div>

> "Meridian" is a placeholder brand name. Change it in [`lib/site.ts`](lib/site.ts) and it changes everywhere.

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Architecture](#architecture)
  - [System overview](#system-overview)
  - [Purchase flow](#purchase-flow)
  - [Who can watch a lesson](#who-can-watch-a-lesson)
  - [Data model](#data-model)
  - [Design rules](#design-rules)
- [Project map](#project-map)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Further docs](#further-docs)

## Features

| For | What they get |
|---|---|
| **Visitors** | Landing page, course catalog, course pages, and free preview lessons with no account |
| **Learners** | Google or GitHub sign-in, a lesson player that remembers where you stopped, completion tracking, an account dashboard, and a Polar billing portal |
| **Buyers** | Three ways to pay: a single course, All-Access (monthly), or Lifetime. A plan finder helps choose |
| **AI** | Cached lesson summaries, plus a private **Ask AI** panel per lesson (Gemini first, Groq as fallback) with daily limits per user and per site |
| **Admins** | `/admin` to create courses, sections and lessons, upload videos and thumbnails straight to ImageKit, set plan prices, and regenerate AI summaries |
| **Operators** | Sentry errors, logs, a cron monitor, and session replays recorded only when an error happens. Legal pages written for India |

## Quick start

**You need:** Node.js 20.9+, a [Neon](https://neon.tech) project with Neon Auth turned on, an [ImageKit](https://imagekit.io) account, and a [Polar](https://polar.sh) **sandbox** organization. Sentry and the AI keys are optional.

```bash
git clone <this-repo> && cd website
npm install
cp .env.example .env.local   # fill in the values; each one is explained in the file
npm run db:migrate           # create the tables
npm run dev                  # http://localhost:3000
```

Then:

1. In Neon Console > Auth, add the Google and/or GitHub OAuth apps. The callback URLs are listed in `.env.example`.
2. Put your email in `ADMIN_EMAILS`, sign in, and open [`/admin`](http://localhost:3000/admin).
3. Set plan prices under **Admin > Pricing**, then create your first course.

## Architecture

### System overview

A single Next.js app runs on Vercel. Pages are Server Components. Changes go through Server Actions. Route Handlers serve webhooks, the cron job, and media signing. External services do the heavy lifting: Neon holds the data and sign-in, Polar handles money, and ImageKit stores and serves the files.

```mermaid
flowchart LR
    user([Browser])

    subgraph vercel["Vercel: Next.js 16 app"]
        proxy["proxy.ts<br/>early auth redirect"]
        pages["Pages<br/>Server Components"]
        actions["Server Actions"]
        api["Route Handlers<br/>/api/*"]
        cron["Cron, daily<br/>/api/cron/polar"]
        modules["modules/*<br/>business logic"]
    end

    subgraph neon["Neon"]
        db[("Postgres<br/>Drizzle ORM")]
        auth["Neon Auth<br/>Better Auth"]
    end

    polar["Polar<br/>checkout, billing, tax"]
    ik["ImageKit<br/>video and image CDN"]
    ai["Gemini / Groq<br/>AI answers"]
    sentry["Sentry"]

    user --> proxy --> pages
    user --> actions
    user --> api
    pages --> modules
    actions --> modules
    api --> modules
    cron --> modules
    modules --> db
    pages --> auth
    auth -. "Google / GitHub OAuth" .- user
    modules --> polar
    polar -- "webhooks" --> api
    modules --> ik
    user -- "signed video URLs" --> ik
    modules --> ai
    vercel -. "errors, via /monitoring tunnel" .-> sentry
```

### Purchase flow

Polar is the merchant of record. The app never sees card details. Access is granted **only** from a verified webhook, so a success-page redirect can't be faked into access.

```mermaid
sequenceDiagram
    autonumber
    actor L as Learner
    participant App as Next.js app
    participant P as Polar
    participant DB as Postgres

    L->>App: Click Buy (/checkout?product=...)
    App-->>L: Sign in first if needed (returns to /checkout)
    App->>P: Create checkout session
    App-->>L: Redirect to Polar Checkout
    L->>P: Pay
    P-->>L: Redirect to /checkout/success
    loop until access exists
        L->>App: GET /api/checkout/status
    end
    P->>App: POST /api/webhooks/polar (signed)
    App->>App: Verify signature
    App->>DB: One transaction: record delivery ID,<br/>write payment facts, update entitlements
    App-->>P: 200 OK (duplicates exit early)
    App->>DB: Queue follow-up Polar calls (outbox)
    Note over App,P: Sent right after the response, retried by the daily cron
    App-->>L: Status: access granted
```

### Who can watch a lesson

One function, `decideLessonAccess` in [`modules/access/lesson-access.ts`](modules/access/lesson-access.ts), makes this decision. Lesson pages, the video URL signer and progress saving all call it, so they can never disagree.

```mermaid
flowchart TD
    start([Lesson request]) --> admin{Admin?}
    admin -- yes --> allow([Allow])
    admin -- no --> status{Course status}
    status -- draft --> deny([Not found])
    status -- archived --> archived{Entitlement started<br/>before archiving?}
    archived -- yes --> allow
    archived -- no --> deny
    status -- published --> preview{Free preview<br/>or $0 course?}
    preview -- yes --> allow
    preview -- no --> owns{Active entitlement:<br/>course or All-Access?}
    owns -- yes --> allow
    owns -- no --> paywall([Show paywall])
```

### Data model

Payment **facts** (purchases, subscriptions, webhook events) are never deleted. **Entitlements** are derived from them, and they are the only thing the access check reads.

```mermaid
erDiagram
    courses ||--o{ sections : has
    sections ||--o{ lessons : has
    courses }o--o| media_assets : thumbnail
    lessons }o--o| media_assets : video
    lessons ||--o{ lesson_progress : tracks
    lessons ||--o| lesson_ai : "summary and transcript"
    lessons ||--o{ ai_questions : "Ask AI"
    courses ||--o{ course_purchases : "bought as"
    courses ||--o{ entitlements : "grants (COURSE scope)"
    course_purchases ||--|| entitlements : source
    subscriptions ||--|| entitlements : source
    lifetime_purchases ||--|| entitlements : source

    entitlements {
        uuid user_id
        enum scope "COURSE or ALL_ACCESS"
        uuid course_id "null for ALL_ACCESS"
        enum source_type
        text source_id
        timestamp starts_at
        timestamp ends_at
        timestamp revoked_at
    }
```

Supporting tables: `webhook_events` (unique delivery IDs, for idempotency), `polar_operations` (an outbox of Polar calls to retry), `rate_limits` (checkout, uploads, video signing, progress, Ask AI), `plans` (Polar products and prices for All-Access and Lifetime) and `polar_customers` (links users to Polar). The full schema is in [`db/schema.ts`](db/schema.ts).

### Design rules

- **One gate for access.** Payment code writes facts and updates entitlements. Only the entitlements module decides what someone owns.
- **Webhooks are idempotent.** The delivery ID is recorded first in the same transaction, so a replayed delivery changes nothing. Out-of-order subscription events are resolved by Polar's modified timestamp.
- **An outbox for outside calls.** Polar calls that follow a webhook (for example, cancelling a subscription after a Lifetime purchase) are queued in `polar_operations`. They run right after the response, and the cron job retries failures and reconciles subscription drift.
- **Media stays private.** Videos are signed per request, and only after the access check passes. Uploads go directly from the admin's browser to ImageKit using short-lived server-signed tokens.
- **The AI is cheap by design.** Summaries are generated once and cached in `lesson_ai`. Page views never call a model. Ask AI counts only answers it actually received against the daily limits.

## Project map

```text
.
├── app/                        Routes (App Router)
│   ├── page.tsx                Landing page and catalog
│   ├── courses/[slug]/         Course page, and lessons/[lessonSlug]/ for the player
│   ├── account/                Learner dashboard
│   ├── checkout/               Starts Polar checkout; success/ polls for access
│   ├── auth/sign-in/           Google and GitHub sign-in
│   ├── admin/                  Courses, lessons, pricing (admins only)
│   ├── (legal)/                Terms, Privacy, Refunds
│   ├── contact/                Contact page
│   ├── monitoring/             Sentry tunnel (avoids ad blockers)
│   └── api/
│       ├── webhooks/polar/     Payment webhooks
│       ├── cron/polar/         Retries the outbox and reconciles subscriptions
│       ├── checkout/status/    Polled by the success page
│       ├── billing/portal/     Opens the Polar customer portal
│       ├── media/sign/         Signed video URLs (after the access check)
│       ├── admin/uploads/auth/ ImageKit upload tokens
│       ├── progress/           Saves playback position
│       └── auth/[...path]/     Neon Auth handler
├── modules/                    Business logic, one folder per domain
│   ├── access/                 decideLessonAccess: the single access rule
│   ├── payments/               checkout, webhooks, entitlements, outbox, sync
│   ├── courses/                queries, admin actions, validation
│   ├── learning/               progress and completion
│   ├── ai/                     summaries, Ask AI, usage limits
│   ├── media/                  upload rules, unused-file cleanup
│   └── account/                account deletion
├── lib/                        Shared helpers: auth, Polar and ImageKit clients,
│                               rate limits, site config (site.ts)
├── components/                 UI by area: landing, course, admin, payments, ui
├── db/                         Drizzle schema and SQL migrations
├── content/                    Landing copy, legal text, testimonials
├── tests/
│   ├── unit/                   Vitest: access rules, payment rules, AI, auth
│   └── e2e/                    Playwright, with fake Polar and Neon Auth servers
├── scripts/                    prune-media, transcribe-lesson
├── proxy.ts                    Early redirect for signed-out users; finishes OAuth
└── vercel.json                 Cron schedule
```

## Configuration

### Environment variables

Every variable is documented in [`.env.example`](.env.example). In short:

| Variable | Required | Purpose |
|---|:-:|---|
| `DATABASE_URL` | ✅ | Neon Postgres. Also needed at **build time**, because the catalog is prerendered |
| `NEON_AUTH_BASE_URL` | ✅ | Neon Auth URL (ends in `/neondb/auth`) |
| `NEON_AUTH_COOKIE_SECRET` | ✅ | 32+ characters, different for each environment |
| `ADMIN_EMAILS` | ✅ | Comma-separated emails allowed into `/admin` |
| `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` | ✅ | File storage and playback. `IMAGEKIT_ID` only for custom domains |
| `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET` | ✅ | Payments |
| `POLAR_SERVER` | ✅ | `sandbox` (default) or `production` |
| `CRON_SECRET` | ✅ | Bearer token for `/api/cron/polar` |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` | – | Monitoring. Empty turns Sentry off |
| `GEMINI_API_KEY`, `GROQ_API_KEY` (+ model names) | – | AI features. Optional: see `AI_FEATURES.md` |
| `AI_USER_DAILY_LIMIT`, `AI_SITE_DAILY_LIMIT` | – | Ask AI limits (defaults: 10 and 300 per 24 hours) |
| `TEST_DATABASE_URL` | – | A separate Neon branch for end-to-end tests |

Google and GitHub client secrets are **not** app variables. Enter them in Neon Console > Auth.

### Site settings

Launch settings live in [`lib/site.ts`](lib/site.ts):

- `site.name`: the brand name.
- Legal details (`email`, `grievanceOfficer`, `jurisdiction` and others), used on the legal pages. `email` is the inbox for support, refunds and privacy requests.
- `instructor`: name, one-line bio and photo. While it is `null`, course pages hide the instructor block.
- `refundGuarantee`: text such as "30-day money-back guarantee". While it is `null`, nothing is shown, because the refund policy isn't decided yet.

Testimonials are in `content/testimonials`. The Reviews section and its nav link appear only when that list has entries.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Make a production build, then run it |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests (Vitest) |
| `npm run test:e2e` | Run the Playwright tests |
| `npm run db:generate` | Make a migration after you change `db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run media:prune` | Delete ImageKit files that no course or lesson uses |
| `npm run ai:transcribe` | Transcribe a lesson video with Groq Whisper |

## Testing

- **Unit tests** (`tests/unit`) cover the pure rules: lesson access, payment and webhook ordering, AI provider fallback and usage limits, and auth config.
- **End-to-end tests** (`tests/e2e`) run the real app against fake Polar and Neon Auth servers (`fake-polar.mjs`, `fake-neon-auth.mjs`). They cover sign-in, checkout and webhooks, learning, admin uploads, Ask AI and account deletion.

> ⚠️ The end-to-end tests create and delete data. Set `TEST_DATABASE_URL` to a separate Neon branch, never production.

### CI

[`.github/workflows/security.yml`](.github/workflows/security.yml) runs on every pull request: lint, a production build, `npm audit` (high severity and above) and a gitleaks secret scan. The build needs a `DATABASE_URL` repository secret, because it prerenders the catalog. A read-only Neon branch is enough.

## Deployment

The app is set up for **Vercel**.

1. Import the GitHub repository into Vercel.
2. Add every variable from `.env.example` for Production. Generate new values for `NEON_AUTH_COOKIE_SECRET` and `CRON_SECRET` (`openssl rand -base64 32`).
3. Run `npm run db:migrate` against the production database.
4. In Neon Auth, add your domain as a trusted domain. Set the OAuth callback URLs in Google and GitHub.
5. Create the Polar webhook at `https://<your-domain>/api/webhooks/polar` (API version 2026-10).

**Cron:** `vercel.json` calls `/api/cron/polar` once a day (midnight UTC), because the Hobby plan allows only daily cron jobs. On Vercel Pro, change it to every 15 minutes (`*/15 * * * *`) in both `vercel.json` and `app/api/cron/polar/route.ts`. On a host without cron, use a free scheduler such as cron-job.org with the header `Authorization: Bearer <CRON_SECRET>`.

> **Plan note:** Vercel's Hobby plan is for non-commercial use. Selling courses needs Vercel Pro or another host.

### Going live with real payments

- [ ] Set `POLAR_SERVER=production` with the production `POLAR_ACCESS_TOKEN` and `POLAR_WEBHOOK_SECRET`. Keep `.env.local` on sandbox.
- [ ] Use a separate production database. Sandbox product IDs don't exist in production.
- [ ] Re-save each paid course and plan in `/admin`. This creates their products in the live Polar organization.
- [ ] Fill in `instructor`, the legal details and (once decided) `refundGuarantee` in `lib/site.ts`.
- [ ] Read `LEGAL_REVIEW.md`.
- [ ] Make one real low-price purchase, then refund it.

## Troubleshooting

| Problem | Likely cause |
|---|---|
| Build fails while prerendering | `DATABASE_URL` is missing at build time (Vercel or CI) |
| Thumbnails blocked by the image optimizer | `IMAGEKIT_URL_ENDPOINT` is missing at build time |
| Sign-in loops back to the sign-in page | The domain isn't trusted in Neon Auth, or the OAuth callback URL is wrong |
| `/admin` shows 404 | Your email isn't in `ADMIN_EMAILS`, or it isn't verified by the provider |
| Paid, but no access | The webhook didn't arrive. Check the Polar webhook logs and its secret. The success page waits for the webhook |
| Checkout fails after switching to production | The products are sandbox IDs. Re-save courses and plans in `/admin` |

## Further docs

| File | Contents |
|---|---|
| [`Plan.md`](Plan.md) | Original spec, decisions, open risks and build phases. Some early details have changed since, such as sign-in now being OAuth only |
| [`AI_FEATURES.md`](AI_FEATURES.md) | How summaries, Ask AI and transcription work, and the free-tier limits |
| [`LEGAL_REVIEW.md`](LEGAL_REVIEW.md) | Notes on the legal pages and what to do before launch |
| [`design/`](design/) | Design system and course catalog |
| [`AGENTS.md`](AGENTS.md) | Rules for AI coding agents (this Next.js version differs from older docs) |
