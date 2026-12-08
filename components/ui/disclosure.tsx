import type { ReactNode } from "react";

/**
 * A question row that opens into a card. Native, so it needs no JavaScript.
 * Rows sharing a `name` behave as an accordion, with one open at a time.
 */
export function Disclosure({
  title,
  children,
  name,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  name?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details
      name={name}
      open={defaultOpen}
      className="group rounded-3xl border border-transparent bg-muted/80 transition-colors duration-300 ease-soft open:border-input open:bg-card"
    >
      <summary className="flex list-none items-center justify-between gap-4 py-2 pr-2 pl-5 text-body font-medium tracking-tight md:pl-6 md:text-lead [&::-webkit-details-marker]:hidden">
        {title}
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition duration-300 ease-soft group-open:bg-muted group-open:text-foreground">
          <svg
            viewBox="0 0 16 16"
            aria-hidden="true"
            className="size-3.5 stroke-current stroke-[1.5] transition-transform duration-300 ease-soft group-open:rotate-45"
          >
            <path d="M8 2v12M2 8h12" />
          </svg>
        </span>
      </summary>
      <div className="max-w-[68ch] space-y-3 px-5 pt-1 pb-6 text-body text-muted-foreground md:px-6">
        {children}
      </div>
    </details>
  );
}
