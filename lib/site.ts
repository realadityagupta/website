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
    { label: "Reviews", href: "/#reviews" },
    { label: "Licenses", href: "/#licenses" },
    { label: "FAQ", href: "/#faq" },
  ],
  // Widened so "not set yet" isn't mistaken for "never set".
  instructor: instructor as Instructor | null,
  refundGuarantee: refundGuarantee as string | null,
} as const;
