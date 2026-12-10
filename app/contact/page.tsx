import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/landing/hero";
import { CopyButton } from "@/components/site/copy-button";
import { ReportProblemButton } from "@/components/site/report-problem-button";
import { SiteFooter } from "@/components/site/footer";
import { ButtonLink } from "@/components/ui/button";
import { Accent, Eyebrow } from "@/components/ui/section";
import { REFUND_DAYS } from "@/content/legal";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: `How to reach ${site.name} about courses, your account, billing, refunds or privacy.`,
};

const { email } = site.legal;

type Topic = { title: string; text: string; action: { label: string; href: string } };

const topics: Topic[] = [
  {
    title: "Courses and Your Account",
    text: "Can't open a lesson, video not playing, or trouble signing in? Tell us the course and lesson, and what you see.",
    action: { label: "Email Support", href: `mailto:${email}?subject=${encodeURIComponent("Help with my account")}` },
  },
  {
    title: "Billing and Receipts",
    text: "Change your card, download receipts or cancel All-Access yourself, any time, from the billing portal.",
    action: { label: "Manage Billing", href: "/api/billing/portal" },
  },
  {
    title: "Refunds",
    text: `Within ${REFUND_DAYS} days of buying? Email us from your account address with the purchase date. No reason needed.`,
    action: { label: "Read the Refund Policy", href: "/refunds" },
  },
  {
    title: "Privacy and Your Data",
    text: "Delete your account yourself from your account page, or email us for a copy of your data or a correction. We reply within 30 days.",
    action: { label: "Read the Privacy Policy", href: "/privacy" },
  },
];

export default function ContactPage() {
  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <SiteHeader />
      <main className="frame flex-1 pt-12 pb-20 md:pt-20 md:pb-28">
        <Eyebrow icon="mail" className="text-on-page-muted">Contact</Eyebrow>
        <h1 className="mt-5 text-title text-on-page">
          Get in <Accent>Touch</Accent>
        </h1>
        <p className="mt-5 max-w-2xl text-lead text-on-page-muted">
          One inbox for everything, read by a person. We aim to reply within 2 business days.
        </p>

        <section aria-labelledby="email-title" className="mt-12 max-w-3xl rounded-[10px] border border-border bg-background/40 p-6 backdrop-blur-sm md:p-8">
          <h2 id="email-title" className="font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">
            Email
          </h2>
          <p className="mt-3 text-heading break-all select-all">{email}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href={`mailto:${email}`}>Open Email App</ButtonLink>
            <CopyButton text={email} label="Copy Address" />
          </div>
          <p className="mt-5 text-caption text-muted-foreground">
            Writing from the address on your account helps us find your purchases faster.
          </p>
        </section>

        <section aria-labelledby="report-title" className="mt-6 flex max-w-3xl flex-col gap-4 rounded-[10px] border border-border p-6 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div>
            <h2 id="report-title" className="text-lead font-medium">Something Broken?</h2>
            <p className="mt-1 text-body text-muted-foreground">
              Report it here instead. We automatically see what went wrong on your screen, so you don&apos;t need screenshots.
            </p>
          </div>
          <ReportProblemButton source="contact" className="shrink-0" />
        </section>

        <section aria-labelledby="topics-title" className="mt-16 max-w-5xl">
          <h2 id="topics-title" className="text-heading">
            What Do You Need?
          </h2>
          <ul className="mt-6 grid border-t border-border sm:grid-cols-2">
            {topics.map((topic) => (
              <li key={topic.title} className="flex flex-col border-b border-border py-7 sm:odd:pr-8 sm:even:border-l sm:even:pl-8">
                <h3 className="text-lead font-medium">{topic.title}</h3>
                <p className="mt-2 flex-1 text-body text-muted-foreground">{topic.text}</p>
                <ButtonLink href={topic.action.href} variant="link" className="mt-4 self-start">
                  {topic.action.label}
                </ButtonLink>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-caption text-muted-foreground">
            Read the <Link href="/terms" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-current">Terms of Service</Link> for how accounts and plans work.
          </p>
        </section>
      </main>
      <SiteFooter current="/contact" />
    </div>
  );
}
