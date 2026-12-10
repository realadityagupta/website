import rehypeShiki from "@shikijs/rehype";
import type { Components } from "react-markdown";
import { cacheLife } from "next/cache";
import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import { createCssVariablesTheme } from "shiki/core";
import { cn } from "@/lib/utils";

// Shiki writes var(--shiki-*) colours. lesson-notes CSS maps them onto the --code-* tokens,
// so highlighting follows the light and dark themes.
const theme = createCssVariablesTheme({ name: "design-tokens", variablePrefix: "--shiki-" });

const components: Components = {
  h1: (props) => <h2 className="mt-10 mb-4 text-heading" {...props} />,
  h2: (props) => <h2 className="mt-10 mb-4 text-heading" {...props} />,
  h3: (props) => <h3 className="mt-8 mb-3 text-lead font-medium" {...props} />,
  p: (props) => <p className="my-4 text-body leading-relaxed text-muted-foreground" {...props} />,
  ul: (props) => <ul className="my-4 list-disc space-y-2 pl-6 text-body text-muted-foreground" {...props} />,
  ol: (props) => <ol className="my-4 list-decimal space-y-2 pl-6 text-body text-muted-foreground" {...props} />,
  a: ({ href, ...props }) => (
    <a
      href={href}
      className="text-foreground underline decoration-signal underline-offset-4"
      {...(href?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    />
  ),
  blockquote: (props) => <blockquote className="my-5 border-l-2 border-signal pl-4 text-muted-foreground italic" {...props} />,
  // Shiki sets its own class and background on <pre>, so merge rather than replace.
  pre: ({ className, ...props }) => (
    <pre
      className={cn("my-5 overflow-x-auto rounded-[10px] border border-border p-4 font-mono text-caption leading-relaxed", className)}
      {...props}
    />
  ),
  code: ({ className, ...props }) =>
    className ? (
      <code className={className} {...props} />
    ) : (
      <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.9em] text-foreground" {...props} />
    ),
  table: (props) => (
    <div className="my-5 overflow-x-auto">
      <table className="w-full border-collapse text-caption" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-input px-3 py-2 text-left font-medium" {...props} />,
  td: (props) => <td className="border-b border-border px-3 py-2 text-muted-foreground" {...props} />,
};

/**
 * Lesson notes from the admin's Markdown. Raw HTML is never rendered
 * (react-markdown escapes it), and code blocks are highlighted on the server.
 * `noImages` is for AI output: an image there could be told (by text in a
 * transcript) to load a URL carrying the learner's question to another site,
 * so images are dropped entirely.
 */
export async function LessonNotes({ markdown, noImages = false }: { markdown: string; noImages?: boolean }) {
  // Cached by its input: the same notes are highlighted once, and an edit makes a new entry.
  "use cache";
  cacheLife("max");
  return (
    <div className="lesson-notes">
      <MarkdownAsync
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeShiki, { theme, fallbackLanguage: "text", lazy: true }]]}
        components={components}
        {...(noImages ? { disallowedElements: ["img"], unwrapDisallowed: true } : {})}
      >
        {markdown}
      </MarkdownAsync>
    </div>
  );
}
