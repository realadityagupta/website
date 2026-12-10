import type { ComponentProps, ReactNode } from "react";
import {
  Activity,
  BadgeCheck,
  BookOpenCheck,
  CircleCheck,
  CircleHelp,
  CirclePlay,
  CodeXml,
  Compass,
  Gift,
  History,
  Info,
  LayoutDashboard,
  LibraryBig,
  ListVideo,
  LogIn,
  Mail,
  MessageSquareQuote,
  PencilLine,
  Plus,
  Rocket,
  Route,
  Scale,
  SearchX,
  ShieldCheck,
  Sparkle,
  Tag,
  Target,
  TriangleAlert,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const glows = {
  left: "-left-[35vw]",
  right: "-right-[35vw]",
  center: "left-1/2 -translate-x-1/2",
};

/**
 * One band of the page. It has no background or edges of its own, so sections
 * run together as a single surface. `glow` adds soft light that fades to
 * nothing on every side, and needs the `isolate` page wrapper to sit behind.
 */
export function Section({
  glow,
  className,
  children,
  ...props
}: ComponentProps<"section"> & { glow?: keyof typeof glows }) {
  return (
    <section className={cn("relative py-16 md:py-24", className)} {...props}>
      {glow && (
        <span
          aria-hidden="true"
          className={cn(
            "glow pointer-events-none absolute top-1/2 -z-10 h-[max(100%,60rem)] w-[110vw] -translate-y-1/2",
            glows[glow],
          )}
        />
      )}
      <div className="frame">{children}</div>
    </section>
  );
}

/**
 * The small mint icons that mark eyebrows and labels (they replaced the plain
 * mint square). Chosen by name, so client components can pass them too.
 */
export const markIcons = {
  play: CirclePlay,
  library: LibraryBig,
  route: Route,
  quote: MessageSquareQuote,
  tag: Tag,
  help: CircleHelp,
  compass: Compass,
  rocket: Rocket,
  code: CodeXml,
  scale: Scale,
  mail: Mail,
  user: UserRound,
  login: LogIn,
  check: CircleCheck,
  search: SearchX,
  alert: TriangleAlert,
  info: Info,
  list: ListVideo,
  activity: Activity,
  dashboard: LayoutDashboard,
  pencil: PencilLine,
  plus: Plus,
  badge: BadgeCheck,
  sparkle: Sparkle,
  target: Target,
  book: BookOpenCheck,
  history: History,
  shield: ShieldCheck,
  gift: Gift,
} satisfies Record<string, LucideIcon>;

export type MarkIcon = keyof typeof markIcons;

/** One mint mark icon, sized to sit beside small text. Decorative. */
export function Mark({ icon, className }: { icon: MarkIcon; className?: string }) {
  const Icon = markIcons[icon];
  return <Icon aria-hidden="true" strokeWidth={2} className={cn("size-3.5 shrink-0 text-signal", className)} />;
}

/** Mono label above a heading, led by a mark icon. Colour is inherited. */
export function Eyebrow({
  icon,
  children,
  className,
}: {
  icon: MarkIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 font-mono text-micro tracking-[0.18em] uppercase",
        className,
      )}
    >
      <Mark icon={icon} />
      {children}
    </p>
  );
}

/** The serif italic phrase that gives each heading its emphasis. */
export function Accent({ children }: { children: ReactNode }) {
  return (
    <em className="font-accent text-[1.12em] leading-none tracking-[-0.03em] text-on-page-accent">
      {children}
    </em>
  );
}

/** Eyebrow and heading, the same way every section opens. */
export function SectionHeader({
  eyebrow,
  icon,
  children,
  className,
}: {
  eyebrow: string;
  icon: MarkIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Eyebrow icon={icon} className="text-muted-foreground">
        {eyebrow}
      </Eyebrow>
      <h2 className="mt-5 max-w-[17em] text-title">{children}</h2>
    </div>
  );
}
