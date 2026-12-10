# Legal Pages: Review Notes

These notes cover the Terms of Service (`/terms`), Privacy Policy (`/privacy`) and Refund Policy (`/refunds`). All their text is in `content/legal.ts`, and the operator's details are in `site.legal` in `lib/site.ts`.

> **These drafts are not legal advice.** They were written from a code audit, to be accurate to how Meridian works. Before publishing, have them reviewed by a qualified lawyer in India, in particular for the Digital Personal Data Protection Act, 2023 and its Rules, the Consumer Protection Act, 2019 and its e-commerce rules, and the Information Technology Act, 2000.

## Values confirmed by the operator (2026-12-10)

| Item | Value |
|---|---|
| Operator | Aditya Gupta, an individual |
| Location shown | New Delhi, India (no street address) |
| Governing law and courts | India; courts at New Delhi, exclusive jurisdiction |
| Minimum age | 18 |
| Audience | India (DPDP Act) |
| Shutdown notice | 30 days |
| Account deletion | By email request, within 30 days |
| Payment records | Kept 8 years |
| Ask AI history | Kept until the account is deleted |
| Liability cap | What the user paid in the last 12 months |
| Refunds | 14 days, under 30% of a course completed (unchanged) |

## Still to do before launch

1. **Contact email.** `site.legal.email` is still `support@example.com`. Set a real inbox. It's used for support, refunds, privacy requests and grievances.
2. **Grievance contact.** The policy names Aditya Gupta at that email. Check what the DPDP Rules require for an individual Data Fiduciary when they apply: for example, a published contact, and response times.
3. **Lawyer review** of everything below the line in each section, especially the limitation of liability, the indemnity, and transfers outside India.

## Evidence for each claim

| Claim in the pages | Where the code supports it |
|---|---|
| Sign-in is **Google or GitHub only**; there are no passwords | `lib/auth/client.ts:8` (`"google" \| "github"`); `app/auth/sign-in/page.tsx` renders only `SocialSignIn` |
| Name, email, verification status and avatar come from the provider | `lib/auth/user.ts` (`getCurrentUser`) |
| A verified email is required to buy | `modules/payments/checkout.ts` (the `emailVerified` check) |
| Terms accepted on sign-in | `app/auth/sign-in/page.tsx` ("By continuing, you agree to our Terms and Privacy Policy") |
| Free previews and free courses are open; drafts are hidden; archived courses stay open to earlier owners | `modules/access/lesson-access.ts:22-30` |
| Single Course, All-Access and Lifetime; buying twice is refused | `modules/payments/rules.ts` (`checkoutBlockReason`) |
| Lifetime cancels an active subscription at period end | `modules/payments/webhooks.ts` (the `CANCEL_SUBSCRIPTION` queue) |
| Access continues while a renewal is retried and through the paid period; a full refund ends access, a partial one doesn't | `modules/payments/rules.ts` (`subscriptionAccess`, `purchaseStatusFor`); `webhooks.ts` (`applyOrderStatus`) |
| New prices apply to new purchases only | `modules/payments/sync.ts` (a new price is added; existing subscriptions keep theirs) |
| Polar is the merchant of record and receives name, email and user ID | `modules/payments/checkout.ts:57-60` |
| Payment records and Polar notifications are kept | `db/schema.ts:240` ("Never deleted"); `webhooks.ts:55` stores the full payload |
| Delete Account removes the account, progress and Ask AI history straight away; payment records are kept | `modules/account/actions.ts` (`deleteMyAccount`), `components/auth/delete-account.tsx` |
| Ask AI limits (per person and site-wide, rolling 24 h) | `modules/ai/usage.ts`, `modules/ai/actions.ts` |
| AI providers receive the question, the last 5 exchanges and the lesson content | `modules/ai/actions.ts` (around `getRecentExchanges` and `askPrompt`); `modules/ai/text.ts` |
| Gemini's free tier may use data to improve Google's products | Google's Gemini pricing page ("Used to improve our products: Yes" on the free tier), checked 2026-12-10 |
| Sentry gets errors, IP address and browser details, the account ID and plan (no name or email), and masked replays only when an error happens | `instrumentation-client.ts` (replay settings, tunnel); `lib/auth/user.ts` (`setUser({ id })`); `modules/payments/entitlements.ts` (`setTag("plan")`) |
| Problem reports can include a name and email | `instrumentation-client.ts` (`feedbackIntegration`; name and email fields shown, optional) |
| No analytics or advertising trackers | No analytics or pixel packages or scripts in the repo |
| Cookie names | Neon Auth (`node_modules/@neon/auth`): `__Secure-neon-auth.session_token`, `.local.session_data`, `.session_challenge`, `neon_auth_session_verifier` |
| Theme saved in local storage | `app/layout.tsx:34`, `components/ui/theme-toggle.tsx:14` |
| Avatars load from Google/GitHub servers | `components/auth/account-menu.tsx` (`<img src={user.image} referrerPolicy="no-referrer">`) |
| Fonts don't contact Google | `app/layout.tsx:2` (`next/font` self-hosts them at build time) |
| IP addresses in rate limits, kept about 1 day | `lib/rate-limit.ts:10,34` |
| HTTPS required (HSTS), private videos through short-lived signed links, payment notifications signature-checked | `next.config.ts` (headers); `app/api/media/sign/route.ts`; `app/api/webhooks/polar/route.ts` |

## Assumptions and promises that aren't enforced by code

These are statements of policy. The operator has to carry them out by hand, so keep them only if they're honoured.

- **Account deletion is self-service.** **Delete Account** on `/account` (`modules/account/actions.ts`, `deleteMyAccount`) deletes in one transaction:
  - `lesson_progress`, `ai_questions`, `entitlements` and `polar_customers`
  - the user's rate-limit counters
  - the sign-in account in `neon_auth."user"`, whose sessions and Google/GitHub links cascade

  It then expires the sign-in cookies. Payment rows and Polar notifications are kept. Deletion is blocked while an All-Access subscription would still renew. It doesn't delete data held by Sentry, Vercel or Polar, which keep their own records; the Privacy Policy says so.
- **Data access, export and correction requests are manual,** by email, within 30 days. There's no export button.
- **Payment records kept 8 years** after deletion: nothing deletes them automatically today (they're kept indefinitely). Add a yearly cleanup if needed.
- **Suspension or closure** of accounts is done by hand (there's no ban feature). The Terms reserve the right; they don't describe an automated process.
- **Refund of the unused part** if an account is closed without cause, and the **30-day shutdown notice**: operator promises.
- **Refund handling** (14 days, under 30%, reply within 2 business days) is manual, through Polar.
- **Changes are announced on the site.** The app doesn't send email, so the pages don't promise email notices.
- **Age 18+** is a rule in the Terms. Nothing in the code checks it.
- **Retention at Sentry and Vercel** follows each provider's settings. The pages don't promise a number.
- **Transfers outside India:** the pages say these are used only where Indian law allows. Check against any list of restricted countries the government publishes.

## Corrected from the previous drafts

The earlier pages claimed things the code doesn't do. They now say:

| Before | Now |
|---|---|
| "Sign in with … an email address and password" | Google or GitHub only |
| "Passwords are stored as a hash" | Removed: there are no passwords |
| "Resend sends account emails" | Removed: the app sends no email |
| "One essential cookie" | The actual list of Neon Auth cookies, plus local and session storage |
| "Purchase records up to 7 years" / "logs a few weeks" | 8 years (confirmed); provider-controlled for Sentry and Vercel |
| "A chargeback suspends access while it's open" | "If a dispute is decided in your favour, we may end the access" (the code has no dispute handling) |
