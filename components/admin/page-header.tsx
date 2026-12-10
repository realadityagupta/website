import Link from "next/link";
import type { ReactNode } from "react";
import { Eyebrow, type MarkIcon } from "@/components/ui/section";

/** Every admin page opens the same way the landing sections do: eyebrow, title, actions. */
export function PageHeader({
  eyebrow,
  icon,
  title,
  description,
  back,
  actions,
}: {
  eyebrow: string;
  icon: MarkIcon;
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-4 inline-block text-caption text-muted-foreground hover:text-foreground">
            ← {back.label}
          </Link>
        )}
        <Eyebrow icon={icon} className="text-muted-foreground">{eyebrow}</Eyebrow>
        <h1 className="mt-4 text-title">{title}</h1>
        {description && <p className="mt-3 max-w-[60ch] text-body text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </header>
  );
}
