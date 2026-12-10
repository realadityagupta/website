import { site } from "@/lib/site";

/*
 * Terms of Service, Privacy Policy and Refund Policy. Written from a code
 * audit (LEGAL_REVIEW.md lists the evidence for each claim, and every
 * assumption). Not legal advice: have a qualified lawyer review before launch.
 *
 * Rule for editing: never state a practice, right or safeguard the code
 * doesn't support. If the product changes, change this file with it, and bump
 * UPDATED.
 */

export const UPDATED = "2026-12-10";
export const REFUND_DAYS = 14;
export const REFUND_PROGRESS_LIMIT = 30;

/** Line icons for the "Short Version" cards (drawn in components/site/legal-icons.tsx). */
export type LegalIcon = "account" | "book" | "card" | "spark" | "shield" | "eye" | "trash" | "clock" | "refund" | "calendar";

/** A paragraph, a bulleted list, or a table. Text supports **bold**, `code` and [label](/internal-path). */
export type LegalBlock = string | { list: string[] } | { table: { caption: string; columns: string[]; rows: string[][] } };
export type LegalSection = {
  id: string;
  title: string;
  /** One sentence in plain words, shown above the full text. */
  plain?: string;
  body: LegalBlock[];
};
export type LegalDoc = {
  slug: "terms" | "privacy" | "refunds";
  /** The switcher label. */
  label: string;
  title: [plain: string, accent: string];
  description: string;
  updated: string;
  summary: { icon: LegalIcon; title: string; text: string }[];
  sections: LegalSection[];
};

const { name } = site;
const L = site.legal;
const contact = `**${L.email}**`;

// ------------------------------------------------------------------ terms

export const terms: LegalDoc = {
  slug: "terms",
  label: "Terms",
  title: ["Terms of", "Service"],
  description: `The agreement between you and ${L.operator}, who runs ${name}: accounts, plans, payments, the AI assistant, and what each of us is responsible for.`,
  updated: UPDATED,
  summary: [
    { icon: "account", title: "One person, one account", text: `Sign in with Google or GitHub. You must be ${L.minimumAge} or older, and an account is for you alone.` },
    { icon: "book", title: "Yours to keep", text: `Single Course and Lifetime don't expire while ${name} runs. All-Access lasts while you're subscribed.` },
    { icon: "card", title: "Polar handles payment", text: "Polar is the seller of record: it charges your card, adds any tax and sends your receipt." },
    { icon: "spark", title: "AI helps, but can be wrong", text: "Summaries and Ask AI answers are written by AI. Check anything important against the lesson." },
  ],
  sections: [
    {
      id: "agreement",
      title: "The Agreement",
      plain: `Using ${name} means you agree to these terms.`,
      body: [
        `These terms are an agreement between you and **${L.operator}**, an individual based in ${L.location}, who operates ${name} ("we", "us"). You accept them when you sign in or buy anything. If you don't agree, please don't use ${name}.`,
        "Our [Privacy Policy](/privacy) and [Refund Policy](/refunds) are part of these terms.",
      ],
    },
    {
      id: "eligibility",
      title: "Who Can Use Meridian",
      plain: `You need to be ${L.minimumAge} or older.`,
      body: [`You must be at least **${L.minimumAge} years old** to create an account or buy. By signing in, you confirm that you are.`],
    },
    {
      id: "accounts",
      title: "Your Account",
      plain: "Sign in with Google or GitHub, and keep it to yourself.",
      body: [
        `You sign in with your **Google** or **GitHub** account. ${name} has no separate password. We receive your name, email address and profile picture from that provider.`,
        {
          list: [
            "To buy, your email address must be **verified** with that provider.",
            "An account is for **one person**. Sharing a sign-in, or reselling access, isn't allowed.",
            "Keeping your Google or GitHub account secure keeps your Meridian account secure.",
            `If you think someone else used your account, email ${contact}.`,
          ],
        },
      ],
    },
    {
      id: "access",
      title: "What You Get",
      plain: "Free lessons for everyone; the rest when you buy a plan.",
      body: [
        "Lessons marked **free preview**, and every lesson in a free course, are open to everyone, even without signing in. Other lessons open when you own the course through one of these plans:",
        {
          list: [
            "**Single Course:** one payment for one course, with no expiry.",
            "**All-Access:** a monthly subscription to every published course, including new ones. It renews each month until you cancel.",
            "**Lifetime:** one payment for every course, now and in the future, with no renewals.",
          ],
        },
        "You can't buy something you already have: checkout refuses it. If you buy Lifetime while subscribed to All-Access, Lifetime starts straight away and your subscription is set to end with the current period. That last period isn't refunded.",
        "We may update or retire courses. A retired course stays open to everyone who owned it before it was retired; new buyers and new subscribers don't get it.",
        `"No expiry" and "Lifetime" mean for as long as ${name} operates. If we ever shut down, we'll give at least **${L.shutdownNoticeDays} days' notice** on the site.`,
      ],
    },
    {
      id: "payments",
      title: "Prices and Payment",
      plain: "Polar takes the payment; new prices only affect new purchases.",
      body: [
        "Prices are shown in US dollars before you pay. Payments are processed by **Polar** (polar.sh), our merchant of record: Polar charges your card, adds any applicable taxes and sends your receipt. Polar's own terms apply to the payment, and your card details never reach us.",
        "We may change prices. A new price applies to new purchases only; an existing All-Access subscription keeps the price you signed up at.",
        "If a renewal payment fails, Polar retries it for a while and your access continues meanwhile. If the payment can't be collected, the subscription ends.",
      ],
    },
    {
      id: "cancelling",
      title: "Cancelling and Refunds",
      plain: "Cancel any time; refunds follow the Refund Policy.",
      body: [
        "Cancel All-Access any time from **Manage Billing** on your account page. You keep access until the end of the period you've paid for, and you won't be charged again.",
        "Refunds follow our [Refund Policy](/refunds). A **full refund** ends the access that purchase gave you; a partial refund doesn't change it.",
      ],
    },
    {
      id: "ai",
      title: "The AI Assistant",
      plain: "AI answers are helpful but can be wrong, and there's a daily limit.",
      body: [
        "Some lessons have an **AI summary**, and you can ask the **Ask AI** assistant about lessons you can watch. Both are written by AI from the lesson's content. They can be wrong or incomplete: check anything important against the lesson. They aren't professional advice.",
        {
          list: [
            "Ask AI has a **daily limit per person** (shown on the lesson page) and a limit for the whole site. We may change these limits or pause the assistant at any time, because it runs on free AI services.",
            "Your questions are sent to the AI providers named in our [Privacy Policy](/privacy#sharing). Don't include personal information in them.",
            "Don't use the assistant to try to get around paid access, to produce harmful content, or to overload the service.",
          ],
        },
      ],
    },
    {
      id: "acceptable-use",
      title: "Acceptable Use",
      plain: "Learn freely; don't copy, share or break things.",
      body: [
        "When using Meridian, you agree **not** to:",
        {
          list: [
            "download, record, copy, publish, resell or share the videos, notes or other course materials;",
            "share your account or try to use someone else's;",
            "get around access controls, video links, rate limits or the AI assistant's limits;",
            "scrape the site, send automated traffic, or try to disrupt or probe its security;",
            "use Meridian for anything unlawful.",
          ],
        },
      ],
    },
    {
      id: "your-content",
      title: "What You Send Us",
      plain: "Your questions and reports stay yours; we just use them to help you.",
      body: [
        "The only things you send us are your **Ask AI** questions and any **problem reports**. They remain yours. You allow us to store and process them to run Meridian, which includes sending them to the service providers described in the Privacy Policy. Ask AI questions and answers are visible only to you.",
      ],
    },
    {
      id: "our-content",
      title: "Our Content",
      plain: "Learn from the courses and use the code you learn; don't redistribute them.",
      body: [
        `All courses, videos, notes, code samples and the design of ${name} belong to ${L.operator} or the people who licensed them to us.`,
        "We give you a **personal, non-transferable licence** to watch and use the courses you have access to for your own learning. You may use the code you learn in your own personal or commercial projects. Everything in [Acceptable Use](#acceptable-use) still applies.",
      ],
    },
    {
      id: "third-parties",
      title: "Other Services",
      plain: "A few trusted services help run Meridian, under their own terms.",
      body: [
        "Meridian relies on other services: **Google** and **GitHub** for sign-in, **Polar** for payments, **ImageKit** for video, **Neon** for data, **Vercel** for hosting, **Sentry** for error monitoring, and **Google Gemini** and **Groq** for the AI assistant. Their terms may apply to how you use them. We aren't responsible for their outages or actions, but we choose them carefully.",
      ],
    },
    {
      id: "termination",
      title: "Ending Your Access",
      plain: "You can leave any time; we can close accounts that break these terms.",
      body: [
        `You can stop using ${name} at any time, and delete your account yourself from your account page (see the [Privacy Policy](/privacy#rights)). Deleting it ends your access to everything you bought and isn't a refund. If you have an All-Access subscription that would renew, cancel it first.`,
        "We may suspend or close an account that breaks these terms, for example by sharing access or copying content. Where reasonable, we'll tell you first. If we close an account without such a reason, we'll refund the unused part of what you paid.",
      ],
    },
    {
      id: "warranty",
      title: "No Guarantees",
      plain: "We work hard on Meridian, but can't promise perfection.",
      body: [
        `${name} and its courses are provided **"as is"**. We don't promise that the site will always be available or error-free, that the courses or AI answers are complete or correct, or that you'll get a particular job or result.`,
      ],
    },
    {
      id: "liability",
      title: "Limits of Liability",
      plain: "If something goes wrong, our liability is limited to what you paid in the last year.",
      body: [
        "As far as the law allows, we aren't liable for indirect, incidental or consequential losses, such as lost profits or data. Our total liability to you for any claim is limited to **the amount you paid us in the 12 months before the claim**.",
        "Nothing in these terms limits rights you have under Indian consumer protection law, or any other law, that can't be excluded.",
      ],
    },
    {
      id: "indemnity",
      title: "Your Responsibility",
      plain: "If misuse by you causes a claim against us, you're responsible for it.",
      body: ["As far as the law allows, you agree to cover our reasonable losses from a claim caused by your breach of these terms or your misuse of Meridian."],
    },
    {
      id: "changes",
      title: "Changes to These Terms",
      plain: "If these terms change, the date at the top changes too.",
      body: [
        "We may update these terms. The date at the top shows the current version. For significant changes, we'll post a notice on the site before they take effect. If you keep using Meridian after that, you accept the new terms.",
      ],
    },
    {
      id: "law",
      title: "Law and Disputes",
      plain: `Indian law applies; courts in ${L.courts} decide disputes.`,
      body: [
        `These terms are governed by the laws of **${L.jurisdiction}**. The courts at **${L.courts}** have exclusive jurisdiction over any dispute, without affecting any right you have to approach a consumer commission under Indian law.`,
        `Before anything formal, please email ${contact}: most problems can be solved quickly.`,
      ],
    },
    {
      id: "contact",
      title: "Contact",
      body: [`${L.operator}, ${L.location}. Email: ${contact}.`],
    },
  ],
};

// ---------------------------------------------------------------- privacy

export const privacy: LegalDoc = {
  slug: "privacy",
  label: "Privacy",
  title: ["Privacy", "Policy"],
  description: `What ${name} collects, why, who it's shared with, how long it's kept, and your rights under India's Digital Personal Data Protection Act, 2023.`,
  updated: UPDATED,
  summary: [
    { icon: "shield", title: "Only what's needed", text: "Your profile from Google or GitHub, your progress, your purchases, and your Ask AI questions." },
    { icon: "card", title: "No card details, ever", text: "Payments happen on Polar. Your card number never reaches our servers." },
    { icon: "eye", title: "No ads, no tracking", text: "No analytics or advertising cookies, and we never sell your data." },
    { icon: "trash", title: "Delete any time", text: "Delete your account yourself from your account page, straight away. Or ask us by email." },
  ],
  sections: [
    {
      id: "who",
      title: "Who We Are",
      plain: `${L.operator} runs ${name} and is responsible for your data.`,
      body: [
        `${name} is run by **${L.operator}**, an individual based in ${L.location}, who decides how your personal data is used (the "Data Fiduciary" under India's Digital Personal Data Protection Act, 2023). Contact and grievances: ${contact}.`,
      ],
    },
    {
      id: "collect",
      title: "What We Collect",
      plain: "Your profile, progress, purchases and questions, plus technical data to keep things working.",
      body: [
        {
          table: {
            caption: "Personal data we collect",
            columns: ["Data", "Where it comes from", "Why"],
            rows: [
              ["**Account:** name, email, whether the email is verified, profile picture", "Google or GitHub, when you sign in", "To run your account and show it's you"],
              ["**Learning progress:** lessons started and completed, where you stopped", "Your use of lessons", "So you can pick up where you left off"],
              ["**Purchases:** what you bought, amount, status, Polar customer, order and subscription IDs, and the payment notifications Polar sends (which include your name and email)", "Polar", "To give you access and keep financial records"],
              ["**Ask AI:** your questions and the answers", "You", "To answer you and show your past answers"],
              ["**Problem reports:** what you write, and a name or email if you add them", "You, through Report a Problem", "To fix what went wrong"],
              ["**Technical data:** IP address, browser and device details, pages and requests, errors, and your account ID and plan (never your name or email)", "Your browser and our servers", "To find and fix errors and keep the service secure"],
            ],
          },
        },
        "We **don't** collect card details (Polar handles them) or passwords (there are none: you sign in with Google or GitHub). We don't use analytics or advertising trackers.",
      ],
    },
    {
      id: "use",
      title: "How We Use It",
      plain: "Only to run Meridian: never for ads, and never sold.",
      body: [
        {
          list: [
            "to run your account and give you access to what you've bought;",
            "to process payments and keep the records the law requires;",
            "to answer your Ask AI questions;",
            "to find and fix errors, prevent abuse and keep Meridian secure;",
            "to reply when you contact us.",
          ],
        },
        "You consent to this when you sign in and use these features, and some of it (like keeping payment records) is required by law. You can withdraw consent at any time by asking us to delete your account. We **never sell** your data, show you ads, or use it to build marketing profiles.",
      ],
    },
    {
      id: "sharing",
      title: "Who Receives It",
      plain: "Only the services that run Meridian, each getting just what it needs.",
      body: [
        {
          table: {
            caption: "Service providers that receive personal data",
            columns: ["Service", "What it receives", "Why"],
            rows: [
              ["**Neon**", "Everything stored in our database, and your sign-in session", "Database and sign-in"],
              ["**Google / GitHub**", "That you're signing in to Meridian. Your browser loads your profile picture from their servers.", "Sign-in, only with the one you choose"],
              ["**Polar**", "Your name, email, account ID and what you buy", "Checkout, payments, tax, receipts, billing portal"],
              ["**ImageKit**", "Your IP address and browser details when you stream a video", "Video delivery"],
              ["**Vercel**", "Your IP address and requests, in hosting logs", "Hosting the website"],
              ["**Sentry**", "Errors, technical data, warning and error logs, problem reports, and a masked replay of the minute before an error", "Finding and fixing errors"],
              ["**Google Gemini** and **Groq**", "Your Ask AI question, your last 5 questions and answers on that lesson, and the lesson's content", "Writing AI answers and summaries"],
            ],
          },
        },
        "We use the **free tiers** of Gemini and Groq. Under Google's free tier, Google may use what it receives to improve its products, so please don't put personal information in your questions.",
        "Session replays hide all text and form inputs and block images and video. They're recorded **only** when an error happens.",
        "We may also share data if the law requires it, or to protect Meridian and its users from fraud or abuse.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies and Browser Storage",
      plain: "Only what sign-in and the site need: no tracking cookies.",
      body: [
        {
          table: {
            caption: "Cookies and browser storage",
            columns: ["Name", "Set by", "Purpose"],
            rows: [
              ["`__Secure-neon-auth.session_token`", "Sign-in (Neon Auth)", "Keeps you signed in"],
              ["`__Secure-neon-auth.local.session_data`", "Sign-in (Neon Auth)", "Remembers who you are between pages, briefly"],
              ["`__Secure-neon-auth.session_challenge`, `neon_auth_session_verifier`", "Sign-in (Neon Auth)", "Completes a sign-in securely; short-lived"],
              ["`theme` (local storage)", "Meridian", "Remembers light or dark mode, on your device only"],
              ["Sentry session (session storage)", "Sentry", "Links an error to its replay while the tab is open"],
            ],
          },
        },
        "All of these are needed for the site to work. There are no analytics or advertising cookies, so there's no cookie banner.",
      ],
    },
    {
      id: "retention",
      title: "How Long We Keep It",
      plain: `Until you ask us to delete it, except payment records, which the law makes us keep for ${L.paymentRecordYears} years.`,
      body: [
        {
          table: {
            caption: "How long data is kept",
            columns: ["Data", "Kept for"],
            rows: [
              ["Account, learning progress, Ask AI history", `Until you delete your account: **immediately** from your account page, or within **${L.deletionDays} days** of an email request`],
              ["Purchases and payment notifications", `**${L.paymentRecordYears} years**, for tax and accounting law, even after your account is deleted`],
              ["IP addresses in rate-limit counters", "About **1 day**"],
              ["Errors, logs, replays and problem reports (Sentry), and hosting logs (Vercel)", "As long as each provider keeps them under its settings"],
            ],
          },
        },
      ],
    },
    {
      id: "rights",
      title: "Your Rights",
      plain: "Delete your account yourself any time; ask us by email for anything else.",
      body: [
        "Under India's Digital Personal Data Protection Act, 2023, you can ask us to:",
        {
          list: [
            "tell you what personal data we have about you and how we use it;",
            "correct, complete or update it;",
            "**delete** it, except the payment records we must keep. You can do this yourself: **Delete Account** on your account page removes your account, progress and Ask AI history straight away. Or email us and we'll do it within " + L.deletionDays + " days;",
            "withdraw your consent, which means deleting your account;",
            "name someone to use these rights for you if you die or can't act yourself.",
          ],
        },
        `For anything else, email ${contact} from the address on your account. We handle these requests by hand and reply within ${L.deletionDays} days. **Grievance contact:** ${L.grievanceOfficer}, at the same email. If you're not satisfied with our answer, you can complain to the Data Protection Board of India.`,
        "You can also manage billing and cancel a subscription yourself under **Manage Billing**, and sign out at any time.",
      ],
    },
    {
      id: "security",
      title: "Security",
      plain: "We protect your data with the safeguards below.",
      body: [
        {
          list: [
            "all connections use HTTPS, which browsers are told to require;",
            "your card details stay with Polar and never reach our servers;",
            "lesson videos are private and only reachable through short-lived signed links;",
            "payment notifications are checked for Polar's signature before they're used;",
            "service keys stay on our servers, and requests are rate-limited.",
          ],
        },
        "No system is perfectly secure. If a breach affects your personal data, we'll tell you and the Data Protection Board as the law requires.",
      ],
    },
    {
      id: "transfers",
      title: "Data Outside India",
      plain: "Some providers store data outside India.",
      body: ["Several of the services above store or process data outside India, for example in the United States or Europe. We use them only where Indian law allows such transfers."],
    },
    {
      id: "children",
      title: "Children",
      plain: `Meridian is for adults (${L.minimumAge}+).`,
      body: [`${name} is only for people aged ${L.minimumAge} or over. We don't knowingly collect data about children; if we learn we have, we'll delete it.`],
    },
    {
      id: "changes",
      title: "Changes to This Policy",
      plain: "If this policy changes, the date at the top changes too.",
      body: ["We may update this policy. The date at the top shows the current version, and we'll post a notice on the site about significant changes."],
    },
    {
      id: "contact",
      title: "Contact",
      body: [`${L.operator}, ${L.location}. Email: ${contact}.`],
    },
  ],
};

// ---------------------------------------------------------------- refunds

export const refunds: LegalDoc = {
  slug: "refunds",
  label: "Refunds",
  title: ["Refund", "Policy"],
  description: `When you can get your money back from ${name}, and how to ask.`,
  updated: UPDATED,
  summary: [
    { icon: "clock", title: `${REFUND_DAYS}-day refunds`, text: `Ask within ${REFUND_DAYS} days, before you've completed ${REFUND_PROGRESS_LIMIT}% of a course, for a full refund.` },
    { icon: "calendar", title: "Cancel any time", text: "All-Access keeps working until the end of the month you've paid for." },
    { icon: "refund", title: "Refunds end access", text: "A full refund removes the access that purchase gave you; your progress is kept." },
  ],
  sections: [
    {
      id: "guarantee",
      title: `${REFUND_DAYS}-Day Refunds`,
      plain: "Changed your mind early on? You get your money back.",
      body: [
        "Every course has free lessons you can watch before paying. If you still change your mind, you can have a **full refund** when both of these are true:",
        {
          list: [
            `you ask within **${REFUND_DAYS} days** of the payment, and`,
            `you've completed less than **${REFUND_PROGRESS_LIMIT}%** of the lessons in any course the purchase unlocked.`,
          ],
        },
        "This applies to Single Course and Lifetime purchases, and to the first payment of an All-Access subscription.",
      ],
    },
    {
      id: "subscriptions",
      title: "All-Access Subscriptions",
      plain: "Cancel any time; renewals aren't refunded.",
      body: [
        "Cancel any time from **Manage Billing** on your account page. Access continues until the end of the period you've paid for, and you won't be charged again.",
        "Renewal payments aren't refunded, and we don't refund part of a month. If a renewal went through by mistake and you haven't used the new period, email us within 7 days and we'll look at it.",
      ],
    },
    {
      id: "lifetime-upgrade",
      title: "Upgrading to Lifetime",
      plain: "Lifetime starts now; your last subscription month isn't refunded.",
      body: ["If you buy Lifetime while subscribed to All-Access, Lifetime starts straight away and your subscription is set to end with the current period. That period isn't refunded."],
    },
    {
      id: "exceptions",
      title: "When We Always Refund",
      plain: "Double charges and faults on our side are always refunded.",
      body: ["Whatever the timing, we'll refund you if you were charged twice for the same thing, if a fault on our side stopped you using what you bought and we couldn't fix it, or if the law gives you that right."],
    },
    {
      id: "how",
      title: "How to Ask",
      plain: "Email us from your account's address.",
      body: [
        `Email ${contact} from the address on your account, with the purchase date or your Polar receipt. Within the ${REFUND_DAYS}-day window you don't need to give a reason.`,
        "We aim to reply within 2 business days. Refunds go through Polar to the card you paid with, and usually arrive within 5 to 10 business days, depending on your bank.",
      ],
    },
    {
      id: "after",
      title: "After a Refund",
      plain: "A full refund ends that purchase's access; your progress stays.",
      body: [
        "A **full refund** removes the access that purchase gave you, straight away. A **partial refund** (for example, a goodwill credit) doesn't change your access.",
        "Your learning progress stays on your account, so if you buy again later you can pick up where you left off.",
      ],
    },
    {
      id: "chargebacks",
      title: "Chargebacks",
      plain: "Please talk to us before disputing a payment.",
      body: ["Please contact us before disputing a payment with your bank: we can usually refund faster than a dispute takes. If a dispute is decided in your favour, we may end the access that purchase gave you."],
    },
  ],
};

export const legalDocs = [terms, privacy, refunds] as const;

/** Rough reading time, for the page header. */
export function readingMinutes(doc: LegalDoc): number {
  const words = JSON.stringify(doc.sections).split(/\s+/).length;
  return Math.max(1, Math.round(words / 220));
}
