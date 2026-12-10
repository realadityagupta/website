import { testimonials } from "@/content/testimonials";


export type Instructor = { name: string; bio: string; avatar: string };

/**
 * The instructor shown on real course pages. Null hides the instructor block
 * until you add your own name, one-line bio and photo path (e.g. /avatars/you.jpg).
 */
const instructor: Instructor | null = null;

/**
 * The refund promise shown beside paid real courses, e.g. "30-day money-back
 * guarantee". Null shows nothing, because a guarantee is a binding promise and
 * the refund policy is still undecided (Plan.md, open risk 6).
 */
const refundGuarantee: string | null = null;

/** Brand name is a placeholder. Changing it here changes it everywhere. */
export const site = {
  name: "Meridian",
  description:
    "In-depth programming courses. Watch a lesson free, then buy one course or get all of them.",
  // Absolute, so they work from every page, not only the landing page.
  nav: [
    { label: "Lessons", href: "/#lessons" },
    { label: "Courses", href: "/#courses" },
    ...(testimonials.length > 0 ? [{ label: "Reviews", href: "/#reviews" }] : []),
    { label: "Licenses", href: "/#licenses" },
    { label: "FAQ", href: "/#faq" },
  ],
  /**
   * Who runs the site and the promises the Terms and Privacy Policy make
   * (content/legal.ts). Confirmed by the operator on 2026-12-10; see
   * LEGAL_REVIEW.md.
   */
  legal: {
    operator: "Aditya Gupta",
    location: "New Delhi, India",
    /** Governing law, and the courts with exclusive jurisdiction. */
    jurisdiction: "India",
    courts: "New Delhi",
    /** Inbox for support, refunds, privacy requests and grievances. */
    email: "arnabgoswamireal0001@gmail.com",
    /** The contact for privacy complaints under India's DPDP Act. */
    grievanceOfficer: "Aditya Gupta",
    minimumAge: 18,
    shutdownNoticeDays: 30,
    deletionDays: 30,
    paymentRecordYears: 8,
  },
  // Widened so "not set yet" isn't mistaken for "never set".
  instructor: instructor as Instructor | null,
  refundGuarantee: refundGuarantee as string | null,
} as const;
