import Link from "next/link";
import type { ReactNode } from "react";
import { legalIcons } from "@/components/site/legal-icons";
import { LegalReading } from "@/components/site/legal-reading";
import { SectionLink } from "@/components/site/section-link";
import { SiteFooter } from "@/components/site/footer";
import { DataTable } from "@/components/ui/data-table";
import { IconChip } from "@/components/ui/icon-chip";
import { Reveal } from "@/components/ui/motion";
import { Accent, Eyebrow, Section } from "@/components/ui/section";
import { legalDocs, readingMinutes, type LegalBlock, type LegalDoc } from "@/content/legal";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/**
 * The inline marks the policy text uses: **bold**, `code` and [label](/path or #id).
 * Builds React elements, never HTML, so the copy can't inject markup.
 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((?:\/|#)[^)\s]*\))/g).map((part, index) => {
    const bold = /^\*\*(.+)\*\*$/.exec(part);
    if (bold) return <strong key={index} className="font-medium text-foreground">{bold[1]}</strong>;
    const code = /^`(.+)`$/.exec(part);
    if (code) return <code key={index} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.85em] break-all text-foreground">{code[1]}</code>;
    const link = /^\[(.+)\]\(((?:\/|#)[^)\s]*)\)$/.exec(part);
    if (link) {
      return (
        <Link key={index} href={link[2]} className="text-foreground underline decoration-signal/60 underline-offset-4 hover:decoration-signal">
          {link[1]}
        </Link>
      );
    }
    return part;
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") return <p>{inline(block)}</p>;
  if ("list" in block) {
    return (
      <ul className="grid gap-2.5">
        {block.list.map((item) => (
          <li key={item} className="flex gap-3">
            <span aria-hidden="true" className="mt-[0.62em] size-1.5 shrink-0 rounded-full bg-signal" />
            <span>{inline(item)}</span>
          </li>
        ))}
      </ul>
    );
  }
  const { caption, columns, rows } = block.table;
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <DataTable
        caption={caption}
        className="min-w-[36rem] text-muted-foreground"
        rows={rows}
        rowKey={(row) => row[0]}
        columns={columns.map((header, column) => ({
          header,
          cell: (row: string[]) => <span className="block py-3 leading-relaxed">{inline(row[column] ?? "")}</span>,
        }))}
      />
    </div>
  );
}

/** Terms, Privacy and Refunds: hero, the short version, then the full text with reading aids. */
export function LegalPage({ doc }: { doc: LegalDoc }) {
  const others = legalDocs.filter((other) => other.slug !== doc.slug);
  const articleId = `${doc.slug}-text`;

  return (
    <>
      <main>
        <Section glow="right" aria-labelledby="legal-title" className="pt-10 pb-12 md:pt-14 md:pb-16">
          <Eyebrow icon="scale" className="text-on-page-muted">Legal</Eyebrow>
          <h1 id="legal-title" className="mt-5 text-title text-on-page">
            {doc.title[0]} <Accent>{doc.title[1]}</Accent>
          </h1>
          <p className="mt-5 max-w-2xl text-lead text-on-page-muted">{doc.description}</p>
          <p className="mt-6 flex flex-wrap items-center gap-2 text-micro">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 backdrop-blur-md">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-signal shadow-[0_0_8px_var(--node-glow)]" />
              Updated <time dateTime={doc.updated}>{dateFormat.format(new Date(`${doc.updated}T00:00:00Z`))}</time>
            </span>
            <span className="rounded-full border border-border bg-card/50 px-3 py-1 backdrop-blur-md">{readingMinutes(doc)} min read</span>
          </p>

          <h2 className="mt-14 font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">The Short Version</h2>
          <ul className={`mt-5 grid gap-4 sm:grid-cols-2 ${doc.summary.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {doc.summary.map((card, index) => (
              <li key={card.title}>
                <Reveal delay={index * 90} className="h-full">
                  <div className="h-full rounded-[10px] border border-border bg-card/60 p-5 backdrop-blur-md transition-colors duration-300 hover:border-input">
                    <IconChip className="size-10 [&_svg]:size-5">{legalIcons[card.icon]}</IconChip>
                    <h3 className="mt-4 text-lead font-medium">{card.title}</h3>
                    <p className="mt-1.5 text-caption text-muted-foreground">{card.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-micro text-muted-foreground">A summary to help you read. The full text below is what applies.</p>
        </Section>

        <div className="frame pb-20 md:pb-28">
          {/* Phones: the contents as a compact dropdown. */}
          <details className="mb-10 rounded-[10px] border border-border bg-card/60 lg:hidden">
            <summary className="cursor-pointer px-5 py-3 text-caption font-medium">On this page · {doc.sections.length} sections</summary>
            <ol className="grid gap-1 border-t border-border px-5 py-3 text-caption text-muted-foreground">
              {doc.sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="flex gap-3 py-1 hover:text-foreground">
                    <span className="font-mono text-micro leading-[inherit] tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </details>

          <div className="grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <LegalReading items={doc.sections.map(({ id, title }) => ({ id, title }))} articleId={articleId} />
              </div>
            </aside>

            <article id={articleId} className="max-w-3xl min-w-0">
              {doc.sections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-title`}
                  className="group/section scroll-mt-24 border-t border-border pt-8 pb-10 first:border-t-0 first:pt-0"
                >
                  <Reveal>
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono text-micro text-signal tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                      <h2 id={`${section.id}-title`} className="text-heading">
                        {section.title}
                      </h2>
                      <SectionLink id={section.id} title={section.title} />
                    </div>
                    {section.plain && (
                      <p className="mt-4 flex flex-col gap-1 rounded-[10px] border-l-2 border-signal bg-signal/5 px-4 py-3 text-caption sm:flex-row sm:gap-3">
                        <span className="shrink-0 font-mono text-micro tracking-[0.12em] text-signal uppercase sm:leading-[inherit]">In plain words</span>
                        <span className="text-foreground">{section.plain}</span>
                      </p>
                    )}
                    <div className="mt-5 grid gap-4 text-body leading-relaxed text-muted-foreground">
                      {section.body.map((block, blockIndex) => (
                        <Block key={blockIndex} block={block} />
                      ))}
                    </div>
                  </Reveal>
                </section>
              ))}

              <Reveal>
                <div className="mt-6 rounded-[10px] border border-border bg-card/60 p-6 backdrop-blur-md md:p-8">
                  <h2 className="text-heading">Questions About This Policy?</h2>
                  <p className="mt-2 text-body text-muted-foreground">We&apos;re happy to explain anything here in plain words.</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/contact" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-caption font-medium text-primary-foreground hover:opacity-85">
                      Contact Us
                    </Link>
                    {others.map((other) => (
                      <Link
                        key={other.slug}
                        href={`/${other.slug}`}
                        className="inline-flex h-11 items-center rounded-full border border-input px-5 text-caption font-medium hover:bg-glass-hover"
                      >
                        {other.title.join(" ")}
                      </Link>
                    ))}
                  </div>
                </div>
              </Reveal>
            </article>
          </div>
        </div>
      </main>
      <SiteFooter current={`/${doc.slug}`} />
    </>
  );
}
