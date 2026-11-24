/*
 * PLACEHOLDER CONTENT. Prices are the Plan.md estimates and move to the
 * database (`plans`) in later phases. Courses live in content/catalog.ts.
 * Inclusions and FAQ answers describe behaviour specified in Plan.md, so
 * update them if those decisions change.
 */

export const topics = [
  "Rust",
  "Go",
  "TypeScript",
  "Postgres",
  "Linux",
  "Concurrency",
  "Networking",
  "Distributed Systems",
];

export const steps = [
  { title: "Watch a Preview", text: "Start with free lessons. You don't need an account." },
  { title: "Pick a License", text: "Buy one course, or get access to all of them." },
  { title: "Build Along", text: "Follow the video with notes, source files and saved progress." },
  { title: "Use It at Work", text: "Bring the models and the code into your own projects." },
];

export const faqs: { question: string; answer: string[] }[] = [
  {
    question: "Can I watch before I pay?",
    answer: [
      "Yes. Selected lessons in each course are open as free previews, and you don't need an account to watch them. They play in the same lesson player as the paid material, with the same video and written notes, so what you see is what you'd be buying.",
      "Progress isn't saved while you're logged out. If you want your place remembered, create an account before you start.",
    ],
  },
  {
    question: "What exactly do I get when I buy a course?",
    answer: [
      "You get every video lesson in that course, written notes beside each lesson, highlighted code you can read at your own pace, and the attachments that go with it, such as source files, PDFs and slides.",
      "You also get a personal dashboard that lists your courses, shows what to continue watching and keeps your learning stats. Any changes made to the course later appear in your account automatically.",
    ],
  },
  {
    question: "Do I keep a course after buying it?",
    answer: [
      "Yes. A single-course purchase is one payment, with no renewal and no expiry date. If a course is ever retired from the catalog, everyone who bought it before then keeps their access.",
    ],
  },
  {
    question: "How does All-Access work?",
    answer: [
      "All-Access unlocks every published course for as long as your subscription is active, and new courses become available to you as soon as they're released. It renews monthly, and you can see invoices and change your payment details in the billing portal.",
      "If a renewal payment fails, you won't be locked out straight away. Your access continues while the payment is retried, and it only stops if the subscription actually ends.",
    ],
  },
  {
    question: "What happens if I cancel All-Access?",
    answer: [
      "You keep full access until the end of the period you've already paid for, and you won't be charged again. After that date, courses from the subscription lock.",
      "Your progress stays on your account, so it will be there if you come back. Any course you bought separately, or a Lifetime license, isn't affected by cancelling.",
    ],
  },
  {
    question: "Can I move from monthly to Lifetime?",
    answer: [
      "Yes. Lifetime access starts as soon as your payment goes through. Your monthly subscription is then set to end at the close of its current period, so it won't renew and there's no overlap to manage.",
      "The month you've already paid for isn't refunded.",
    ],
  },
  {
    question: "How does the platform keep my place?",
    answer: [
      "While you're signed in, your position in a video is saved every few seconds and again when you pause or leave the page. When you return, the lesson resumes from that point, and Continue Watching on your dashboard takes you straight back to it.",
      "A lesson is marked complete automatically once you've watched 90% of it. You can also mark it complete yourself, or undo that at any time.",
    ],
  },
  {
    question: "How do checkout and billing work?",
    answer: [
      "You'll sign in and verify your email first, so your purchase is attached to the right account. Payment then happens on a secure hosted checkout from Polar, our payment provider, which also calculates tax and issues your invoices.",
      "After payment, you'll see a short confirmation screen while your access is activated. From then on, you can open the billing portal from your dashboard to view invoices and manage a subscription.",
    ],
  },
];

export const licenses = [
  {
    id: "course",
    icon: "single",
    name: "Single Course",
    price: "$25",
    period: "one payment",
    badge: null,
    audience: "For learning one specific skill",
    intro: "One course, complete and yours to keep:",
    cta: "Choose a Course",
    href: "#courses",
    featured: false,
    features: [
      "Every video lesson in the course",
      "Written notes beside each lesson",
      "Highlighted code you can read at your own pace",
      "Source files, PDFs and slides to download",
      "Progress saved, with resume on any lesson",
      "Personal dashboard and learning stats",
      "Later updates to the course included",
      "No renewals and no expiry date",
    ],
  },
  {
    id: "monthly",
    icon: "all",
    name: "All-Access",
    price: "$50",
    period: "per month",
    badge: "Every Course",
    audience: "For learning across the whole catalog",
    intro: "Everything in Single Course, for all of them:",
    cta: "Get All-Access",
    href: "/signup?plan=monthly",
    featured: true,
    features: [
      "Every published course, unlocked at once",
      "New courses as soon as they're released",
      "All notes, code and downloads in every course",
      "Progress saved across your whole library",
      "Continue Watching across every course",
      "Stats covering all of your learning",
      "Billing portal with invoices and payment details",
      "Cancel any time and keep your paid period",
    ],
  },
  {
    id: "lifetime",
    icon: "lifetime",
    name: "Lifetime",
    price: "$250",
    period: "one payment",
    badge: "Pays Off in 5 Months",
    audience: "For long-term learners and career builders",
    intro: "Everything in All-Access, without the renewals:",
    cta: "Get Lifetime",
    href: "/signup?plan=lifetime",
    featured: false,
    features: [
      "Every published course, with one payment",
      "Every new course we release after you join",
      "All notes, code and downloads in every course",
      "Progress, resume and dashboard for your whole library",
      "No subscription, renewals or monthly charges",
      "Starts immediately after payment",
      "Replaces a monthly plan if you have one",
      "A single invoice for your records",
    ],
  },
];

type Included = boolean | string;

export const licenseComparison: {
  feature: string;
  single: Included;
  all: Included;
  lifetime: Included;
}[] = [
  { feature: "Courses included", single: "1 of your choice", all: "All published", lifetime: "All published" },
  { feature: "New courses as they're released", single: false, all: true, lifetime: true },
  { feature: "Video lessons", single: true, all: true, lifetime: true },
  { feature: "Written lesson notes", single: true, all: true, lifetime: true },
  { feature: "Highlighted code samples", single: true, all: true, lifetime: true },
  { feature: "Source files, PDFs and slides", single: true, all: true, lifetime: true },
  { feature: "Later updates to your courses", single: true, all: true, lifetime: true },
  { feature: "Saved progress and resume", single: true, all: true, lifetime: true },
  { feature: "Dashboard and learning stats", single: true, all: true, lifetime: true },
  { feature: "Invoices for every payment", single: true, all: true, lifetime: true },
  { feature: "Renewal", single: "None", all: "Monthly", lifetime: "None" },
  { feature: "Access ends", single: "Never", all: "End of paid period", lifetime: "Never" },
];

export const purchaseAssurances = [
  { title: "Preview First", text: "Watch free lessons before you spend anything." },
  { title: "Secure Checkout", text: "Payment, tax and invoices are handled by Polar." },
  { title: "Clear Terms", text: "Only All-Access renews, and you can cancel any time." },
];
