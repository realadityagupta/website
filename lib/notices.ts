/**
 * Every message the ?notice= banner can show. URLs carry only the code, so a
 * crafted link can't put its own words on the site (phishing); unknown codes
 * show nothing. Safe to import on the client.
 */
export const NOTICES = {
  "checkout-rate-limited": "Too many checkout attempts. Please wait a minute and try again.",
  "verify-email": "Please verify your email address before buying.",
  "payments-off": "Payments aren't set up yet. Please try again later.",
  "not-for-sale": "That course isn't for sale.",
  "not-available": "This isn't available to buy yet. Please try again later.",
  "checkout-failed": "We couldn't start the checkout. Please try again in a moment.",
  "has-lifetime": "You already have Lifetime access to every course.",
  "has-subscription": "You already have an All-Access subscription.",
  "resume-subscription": "You still have All-Access. To keep it, resume your plan from Manage Billing.",
  "all-access-includes": "All-Access already includes this course.",
  "owns-course": "You already own this course.",
  "billing-off": "Billing isn't set up yet.",
  "no-billing-history": "There's no billing history on this account yet.",
  "billing-unavailable": "Billing is unavailable right now. Please try again.",
  "account-deleted": "Your account has been deleted. Thanks for learning with us.",
} as const;

export type NoticeCode = keyof typeof NOTICES;

export function noticeMessage(code: string | null): string | null {
  return code && Object.hasOwn(NOTICES, code) ? NOTICES[code as NoticeCode] : null;
}
