# Premium Course Platform: V1 Spec Summary

## Context

A programming-focused course platform with one admin and instructor. Students buy one course (about $25), subscribe to all-access (about $50/month), or buy lifetime all-access (about $250). The app must grow from a few courses to many without structural change.

This is the alignment spec, not the implementation plan. The original brief still applies in full. This document records only the decisions, resolved conflicts and assumptions added during the interview.

Work happens in the existing repo at `website/website` (Next.js 16.4.5, React 19.3, Tailwind 4, no app code yet). Its `AGENTS.md` warns that this Next.js version has breaking changes, so the bundled docs in `node_modules/next/dist/docs/` must be read before writing code.

## Decisions

| Area | Decision |
|---|---|
| Video delivery | Run a signed-HLS test at the start of media work. Use HLS only if unsigned or expired segment access is actually blocked. Otherwise ship signed MP4. |
| Authentication | Self-hosted Better Auth in the Next.js app, with users and sessions in Neon. |
| Account email | Resend sends verification and password-reset email only. |
| Checkout | Login and a verified email are required before Polar Checkout. |
| Pricing | Edited in admin, pushed to Polar through its API, stored locally. Changes made directly in Polar are reconciled by webhook. |
| Lifetime during subscription | Grant lifetime first, then cancel the subscription at period end. No refund. |
| Retiring a course | Statuses are Draft, Published and Archived. Hard delete is blocked once a course has any purchase. |
| Failed renewals | Access continues while Polar retries, and ends only when the subscription actually ends. |
| Refunds | Only a full refund revokes access. A partial refund changes nothing. |
| Design | Dark-first with a light toggle. Strong code display in lessons. |
| Hosting | Vercel. Preview deployments use Neon branches and Polar sandbox. GitHub Actions runs checks. |
| Scale | Under 500 students in the first six months, about 3 to 5 launch courses. |

## Product and flows

- **Visitor:** landing page, catalog, course sales page, free preview lessons without an account.
- **Buyer:** Buy, then signup or login, then email verification, then Polar Checkout. The success page shows "confirming your purchase" and polls until the webhook has created the entitlement.
- **Student:** dashboard (My Courses, Continue Watching, stats), lesson player, Polar Customer Portal for billing.
- **Admin:** course, section and lesson management with drag-and-drop ordering, direct ImageKit uploads, read-only student and entitlement view.
- Scope otherwise follows sections 5, 7, 10 and 11 of the brief.

## Data model

- **Identity:** `users` (role ADMIN or STUDENT, Polar customer ID) plus Better Auth session and account tables.
- **Content:** `courses` (status, `archivedAt`, Polar product reference, price), `sections`, `lessons`, `lessonAttachments`, `mediaAssets`. Parent-child rows use foreign keys and a position column.
- **Payment facts, never deleted:** `coursePurchases`, `lifetimePurchases`, `subscriptions`, `paymentEvents`, `webhookEvents` (unique on delivery ID).
- **Access:** one `entitlements` table derived from the payment facts. Each row has a scope (`COURSE` or `ALL_ACCESS`), an optional `courseId`, a source type and source ID (unique together), `startsAt`, `endsAt` and `revokedAt`. A student can hold several rows without conflict, and revoking one leaves the others intact.
- **Learning:** `lessonProgress`, unique per user and lesson, with `positionSeconds`, `completedAt` and `lastWatchedAt` kept independent.
- **Products:** a `plans` table holds the Polar product and price for monthly and lifetime, so nothing is hardcoded.
- **Future features:** bundles can add an entitlement source type. Certificates, comments, transcripts and waitlists can attach to existing keys without changing these tables.

## Architecture

- Server Components by default. Server Actions for mutations, Route Handlers for webhooks and playback or upload endpoints.
- Module boundaries: auth, users, courses, sections, lessons, payments, entitlements, progress, media, admin, webhooks. Payment code writes facts and calls the entitlements module. Only the entitlements module decides access.
- `canAccessLesson(userId | null, lessonId)` is the single gate for lesson pages, playback URLs and attachments. Order of checks: admin, course visibility, free preview, then active entitlement.
- **Archived rule:** access to an archived course requires an entitlement that started before `archivedAt`.
- **Webhooks:** verify the signature, then in one transaction insert the event ID, write payment facts, and update entitlements. Duplicates exit early. Out-of-order subscription events are handled by comparing Polar's modified timestamp and applying only newer state.
- **Lifetime transition:** the entitlement commits first. The Polar cancellation runs afterward and is recorded as pending until it succeeds. A Vercel Cron job retries pending cancellations and reconciles drift.
- **Media:** all lesson videos and attachments are private ImageKit files, signed on the server after the access check.

## Integrations

| Service | Owns |
|---|---|
| Neon | All application data |
| Better Auth | Sign-in, sessions, password flows |
| Resend | Verification and password-reset email |
| ImageKit | File storage, transformation, signed delivery |
| Polar | Checkout, tax, billing, invoices, customer portal, revenue reporting |
| Sentry | Errors and performance monitoring |
| Vercel | Hosting, preview deployments, cron |

## ASSUMPTIONS

1. Drizzle ORM, since the brief allowed Drizzle or Prisma. It fits Neon's serverless driver well.
2. Brand name is a placeholder held in one config file until you supply it.
3. The admin account is created by a one-time server script from an environment variable. No signup path can produce an ADMIN.
4. Free preview videos are also private and signed, because ImageKit does not allow a file's private status to change. Toggling a lesson's preview flag then needs no file migration. Course promo videos and thumbnails are public.
5. Signed URLs last 30 minutes. If one expires during playback, the player fetches a new one and continues from the same position.
6. Playback position saves every 15 seconds and on pause or page exit. A lesson auto-completes at 90% watched, and students can also mark it complete or undo that manually.
7. Logged-out preview viewers get no saved progress.
8. A monthly subscriber who joins after a course is archived does not get that course. One who held access before archiving keeps it only while subscribed.
9. Price changes affect new purchases only. Existing subscribers stay on their current price unless you change them in Polar.
10. No trials. Coupons and bundles remain V2.
11. Hosted Polar Checkout (redirect) rather than embedded.
12. Video player is Vidstack, which handles MP4 and HLS through one interface, so the HLS test result does not change the player.
13. Markdown renders without raw HTML. Code highlighting uses Shiki.
14. Rate limiting uses Better Auth's built-in limiter plus a Postgres counter for playback, upload and checkout endpoints, avoiding another vendor at this scale.
15. Upload limits: video up to the ImageKit plan maximum, images 10 MB, attachments 100 MB (PDF, ZIP, slides).
16. Students can edit name and password in V1. Account deletion is handled manually by request, and purchase records are kept with personal data anonymized.
17. SEO covers landing, catalog and course pages with metadata, Open Graph and sitemap. Everything else is noindex. Support is the latest two versions of major browsers.
18. Terms, Privacy and Refund pages exist as routes, and you supply the legal text.
19. Testing uses Vitest for access and webhook logic and Playwright for the critical flows, with Polar sandbox. V1 is done when every scenario in section 16 of the brief passes.
20. Monitoring is Sentry only. No product analytics in V1.

## OPEN RISKS

1. **Signed HLS is unproven.** If ImageKit does not protect segments, V1 ships signed MP4 without automatic quality switching.
2. **ImageKit video cost.** Bandwidth is likely the largest running cost, and I have not priced your plan. Check limits on file size, bandwidth and adaptive streaming before uploading a full catalog.
3. **Polar details to verify against current docs before coding:** how the user ID is attached at checkout and returned in webhooks, the exact meaning of `subscription.canceled` versus `subscription.revoked` (third-party sources disagree), the partial-refund payload, and the API for updating prices. Treat `subscription.revoked` as the end of access until confirmed.
4. **Polar product sync.** Each course needs a Polar product, and a failed push could leave a published course unsellable. The admin UI must show sync status and block publishing until sync succeeds.
5. **Resend domain.** Verification email needs a domain you control, and buying is blocked without working email.
6. **Refund policy is yours to set.** A refund on a course already fully watched is a policy question the code cannot solve.
7. **Signed URLs reduce link sharing but do not stop screen capture or an authorized user downloading a video.**
8. **Next.js 16.4.5 differs from common patterns,** so library compatibility with Better Auth, Sentry and Shadcn needs confirming at setup.

# Implementation Plan

## Findings that change the design (checked 2026-11-09)

**Polar, confirmed in official docs**
- `subscription.canceled` means cancellation was requested. Status stays `active` with `cancel_at_period_end: true`. `subscription.revoked` is the end of access, and also fires when payment retries are exhausted. This maps exactly onto the lenient billing decision.
- Cancel at period end is `PATCH /v1/subscriptions/{id}` with `{"cancel_at_period_end": true}`. A 403 `AlreadyCanceledSubscription` counts as success. A 409 `SubscriptionLocked` is retried.
- Checkout accepts `external_customer_id`, and checkout `metadata` is copied to the resulting order and subscription. We send both. Webhooks link to a user through `metadata.userId` first, because the order payload schema could not be read.
- Webhook timeout is 10 seconds, with a 2-second response recommended. Up to 10 retries. The endpoint is disabled after 10 consecutive failures, so failures must alert in Sentry.
- A product's price list is replaced through `PATCH /v1/products/{id}`. Changing an existing price amount in place is not documented, so a price change means creating a new price and dropping the old one from the list.
- API version 2027-01 removes `user_id`, `user`, `price_id` and `price`, and renames `customer_external_id`. Code uses only the new fields: `customer_id`, `customer`, `prices`, `external_customer_id`.

**Polar, still unconfirmed, resolved in sandbox during Phase 4**
- `order.refunded` fields that distinguish a full refund from a partial one.
- Whether `webhook-id` is unique per event. Handlers do not rely on it alone: unique constraints on Polar order ID and subscription ID make writes safe to repeat.
- Whether `modified_at` is reliable for ordering. It is nullable and undocumented for this purpose, so it is used when present, `revoked` is terminal unless newer data proves otherwise, and the cron job reconciles against Polar's API.
- Effect of a new price on existing subscribers (assumption 9).
- The customer portal session API.

**ImageKit**
- Confirmed: private files require a valid signature or named transformation, and private status cannot be changed. The Node helper is `client.helper.buildSrc({ signed: true, expiresIn })`.
- Confirmed: signed-URL enforcement covers only images and videos, so attachments must be uploaded as private files.
- Confirmed: adaptive manifests return `202` for 2 to 5 minutes on first request, so the app requests the manifest right after upload to prepare it.
- Unconfirmed: the docs say nothing about signing with adaptive streaming, so the HLS test stays. The upload API pages did not render, so upload restrictions and size limits are checked in Phase 3.

**Next.js 16.4.5 and libraries**
- `cacheComponents` is already on in `next.config.ts`. Public course content uses `"use cache"` with tags that admin mutations revalidate. Session and entitlement UI, such as the purchase button, streams in a separate Suspense boundary and is never cached.
- `proxy.ts` replaces middleware. It does only optimistic cookie redirects. Real checks live in server functions (`requireUser`, `requireAdmin`, `canAccessLesson`).
- Better Auth, `@sentry/nextjs`, `@polar-sh/nextjs`, `@imagekit/next` and Vidstack all declare support for Next 16 or React 19, or set no conflicting limit.
- Database access uses Neon's WebSocket `Pool` driver, because the HTTP driver cannot run the interactive transactions payments require.

**Additions to the spec**
- A `polarOperations` outbox table holds outgoing Polar calls such as the lifetime cancellation. The webhook handler only records the work, so it stays fast. `after()` attempts it immediately and Vercel Cron retries it.
- Monthly and lifetime checkout creation is refused on the server if the student already has all-access, and course checkout if they already have that course.
- Better Auth's `role` field is declared with `input: false`, so no client request can set it.

## Code layout

Keep the existing root `app/` directory. Add `modules/<domain>/` with `queries.ts`, `actions.ts` and `service.ts` for each domain, `db/` for schema and migrations, `components/` for UI, and `lib/env.ts` for validated environment variables. All server modules import `server-only`.

## Phases

Each phase ends with a gate. I stop and report at each gate before starting the next phase.

**Phase 1: Foundation**
- Read the Next.js proxy, authentication, caching and data-security guides. Install Shadcn, Drizzle, Better Auth, Zod and Resend. Set up theme tokens and dark-first layout.
- Create the complete Drizzle schema, including payment and entitlement tables, and the first migration.
- Set up email and password auth with verification and reset, the admin seed script, `proxy.ts`, and `requireUser` and `requireAdmin`.
- Build `canAccessLesson` with its full Vitest matrix now, ahead of the features that call it.
- *Gate:* signup, verify, login and reset work. A student is refused on admin routes. The access matrix passes.

**Phase 2: Course management**
- Build admin CRUD for courses, sections and lessons, the status transitions including Archived, the delete block, and drag-and-drop ordering with dnd-kit.
- *Gate:* a full course can be built and reordered, every admin action refuses a non-admin, and a purchased course cannot be hard-deleted.

**Phase 3: Media**
- First, run the HLS test: upload a private video, request a signed manifest, then try variant playlists and segments unsigned and with an expired signature, and play it in Vidstack. Record the HLS or MP4 decision.
- Build server-issued upload auth, direct browser uploads with progress and validation, and the playback and attachment endpoints behind `canAccessLesson`. Add rate limits.
- *Gate:* unauthorized users receive no URL, expired links return 401, and playback survives URL refresh.

**Phase 4: Payments**
- Create Polar sandbox products and capture real webhook payloads as test fixtures, resolving the unconfirmed items above.
- Build product and price sync with visible sync status, checkout creation with server guards, the webhook route, entitlement writers, the outbox, the reconcile cron, and portal redirect.
- *Gate:* all payment scenarios pass in sandbox, including replayed and reordered deliveries, full and partial refunds, cancellation, expiry, and lifetime purchase during a subscription.

**Phase 5: Student experience**
- Build landing page, catalog, sales pages with entitlement-aware purchase buttons, and SEO metadata.
- Build the lesson player: curriculum sidebar, safe Markdown with Shiki, attachments, navigation, resume, position saves and 90% auto-complete.
- *Gate:* locked lessons cannot be reached by URL, resume and completion are correct, and layouts work on mobile, tablet and desktop.

**Phase 6: Student dashboard**
- Build My Courses, Continue Watching, stats, account settings and Manage Billing.
- *Gate:* dashboard matches entitlements and progress for each student type, with empty states.

**Phase 7: Admin completion**
- Build the read-only student and entitlement view and polish the course editor, with confirmations, toasts and skeletons.
- *Gate:* admin can inspect what any student owns and why.

**Phase 8: Hardening and launch**
- Add Sentry across server and client with alerts for webhook failures and stuck outbox rows. Add Playwright flows, GitHub Actions, security headers, Vercel and Neon preview branching, legal pages and the production Polar switch.
- *Gate:* every scenario in section 16 of the brief passes, and one real low-price purchase and refund succeeds in production.

## What you need to provide

| Before | Needed |
|---|---|
| Phase 1 | Neon database URL, Resend API key, a domain you control for email, your admin email, brand name (or use the placeholder) |
| Phase 3 | ImageKit account keys and a test video, with signed URLs restricted for videos in its dashboard |
| Phase 4 | Polar sandbox organization, access token and webhook secret |
| Phase 8 | Sentry project, Vercel Pro (its free Hobby plan is non-commercial), Polar production credentials, legal text, real testimonials if any |
