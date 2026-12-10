import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/ui/brand";
import { getCurrentUser } from "@/lib/auth/user";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type FooterLink = { label: string; href: string };

const learn: FooterLink[] = [
  { label: "Courses", href: "/#courses" },
  { label: "Free Lessons", href: "/#lessons" },
  { label: "Pricing", href: "/#licenses" },
  { label: "FAQ", href: "/#faq" },
];

const legal: FooterLink[] = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Refunds", href: "/refunds" },
  { label: "Contact", href: "/contact" },
];

/** Hashes and route handlers need a plain <a>; pages use <Link>. */
function FooterAnchor({ link, current }: { link: FooterLink; current?: boolean }) {
  const className = cn(
    "group relative inline-flex items-center text-muted-foreground transition-colors duration-200 hover:text-foreground",
    current && "text-foreground",
  );
  const body = (
    <>
      <span aria-hidden="true" className={cn("absolute top-1/2 -left-3.5 size-1.5 -translate-y-1/2 bg-mint-300 transition-opacity", current ? "opacity-100" : "opacity-0 group-hover:opacity-100")} />
      {link.label}
    </>
  );
  return /^\/(?!api\b|checkout\b)[a-z]/.test(link.href) ? (
    <Link href={link.href} className={className} aria-current={current ? "page" : undefined}>
      {body}
    </Link>
  ) : (
    <a href={link.href} className={className}>
      {body}
    </a>
  );
}

function Column({ title, links, current }: { title: string; links: FooterLink[]; current?: string }) {
  return (
    <nav aria-label={title}>
      <h2 className="font-mono text-micro tracking-[0.18em] text-muted-foreground/70 uppercase">{title}</h2>
      <ul className="mt-4 grid gap-2.5 text-caption">
        {links.map((link) => (
          <li key={link.label}>
            <FooterAnchor link={link} current={link.href === current} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Reads the session, so it streams in; signed-out links show meanwhile. */
async function AccountColumn() {
  const user = await getCurrentUser();
  const links: FooterLink[] = user
    ? [
        { label: "My Account", href: "/account" },
        { label: "Manage Billing", href: "/api/billing/portal" },
      ]
    : [
        { label: "Sign In", href: "/auth/sign-in" },
        { label: "Get All-Access", href: "/checkout?kind=monthly" },
      ];
  return <Column title="Account" links={links} />;
}

/** Cached, because Cache Components can't read the clock while prerendering. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

/**
 * The site footer: brand and promise, link columns, a legal bar, then the
 * brand name set edge to edge. The footer darkens toward the bottom, and the
 * wordmark stays faint so it reads as texture, not a second headline.
 * `current` marks the page you're on, e.g. "/terms".
 */
export function SiteFooter({ current }: { current?: string }) {
  return (
    <footer className="relative mt-auto overflow-hidden bg-linear-to-b from-transparent via-(--eclipse-core)/45 to-(--eclipse-core)">
      <div className="frame">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 border-t border-border pt-14 pb-12 sm:grid-cols-3 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="col-span-2 max-w-xs sm:col-span-3 md:col-span-1">
            <Brand className="text-lead text-foreground" />
            <p className="mt-4 text-caption text-muted-foreground">
              In-depth programming courses. Watch a lesson free, then buy one course or get all of them.
            </p>
          </div>
          <Column title="Learn" links={learn} />
          <Suspense fallback={<Column title="Account" links={[{ label: "Sign In", href: "/auth/sign-in" }]} />}>
            <AccountColumn />
          </Suspense>
          <Column title="Legal" links={legal} current={current} />
        </div>

        <div className="flex flex-col gap-3 border-t border-border py-6 text-micro text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {site.name}. Payments are processed by{" "}
            <a href="https://polar.sh" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
              Polar
            </a>
            .
          </p>
          <a href="#" className="inline-flex items-center gap-1.5 self-start hover:text-foreground sm:self-auto">
            Back to Top
            <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 fill-none stroke-current stroke-[1.4]">
              <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
            </svg>
          </a>
        </div>
      </div>

      {/* The name again, as art: screen readers already heard it in Brand. */}
      <div aria-hidden="true" className="pointer-events-none -mb-[0.16em] overflow-hidden text-center select-none">
        <p className="bg-linear-to-b from-foreground/55 via-on-page-accent/20 via-55% to-transparent bg-clip-text text-wordmark whitespace-nowrap text-transparent">
          {site.name}
        </p>
      </div>
    </footer>
  );
}
