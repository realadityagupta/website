import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Syntax colours for code-display kinds; shared with the typing preview. */
export const tokens = {
  keyword: "text-code-keyword",
  fn: "text-code-function",
  string: "text-code-string",
  number: "text-code-number",
  type: "text-code-type",
  comment: "text-code-comment italic",
};

/** One syntax-coloured span, for hand-written samples. */
export function Tok({
  k,
  children,
}: {
  k: keyof typeof tokens;
  children: ReactNode;
}) {
  return <span className={tokens[k]}>{children}</span>;
}

/** The framed code surface: a filename bar over numbered lines. */
export function CodeWindow({
  filename,
  meta,
  lines,
  highlight = [],
  className,
}: {
  filename: string;
  meta?: string;
  /** One entry per line of code. */
  lines: ReactNode[];
  /** 1-based line numbers to tint. */
  highlight?: number[];
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "overflow-hidden rounded-[10px] border border-input bg-code-bg text-code-text shadow-[0_40px_80px_-30px_rgb(0_0_0/0.75)]",
        className,
      )}
    >
      <figcaption className="flex items-center justify-between border-b border-border px-4 py-3 font-mono text-micro">
        <span>{filename}</span>
        {meta && <span className="text-code-comment">{meta}</span>}
      </figcaption>
      <pre className="overflow-x-auto py-3 font-mono text-[0.8125rem] leading-[1.7]">
        <code className="block w-max min-w-full">
          {lines.map((line, i) => (
            <span
              key={i}
              className={cn(
                "flex pr-5",
                highlight.includes(i + 1) &&
                  "bg-code-highlight shadow-[inset_2px_0_0_var(--signal)]",
              )}
            >
              <span
                aria-hidden="true"
                className="w-10 shrink-0 pr-3 text-right text-code-comment select-none"
              >
                {i + 1}
              </span>
              <span className="whitespace-pre">{line}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
