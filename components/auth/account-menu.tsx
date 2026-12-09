"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

type NavItem = { label: string; href: string };

export type AccountMenuProps = {
  user: { name: string; email: string; image: string | null };
  plan: "Lifetime" | "All-Access" | null;
  courseCount: number;
  resume: { courseTitle: string; lessonTitle: string; href: string; ratio: number } | null;
  admin: boolean;
  nav: readonly NavItem[];
};

/**
 * A menu button following the WAI-ARIA menu pattern: Enter, Space or ArrowDown
 * opens it on the first item, arrows/Home/End move, Esc closes and returns focus,
 * a click outside or Tab closes it.
 */
function Menu({ label, trigger, triggerClassName, children }: { label: string; trigger: ReactNode; triggerClassName: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Only visible items: the phone-only page links are hidden on wider screens.
  // checkVisibility() needs Safari 17.4+; getClientRects() is empty for display:none elsewhere.
  const items = () =>
    [...(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])].filter((item) =>
      typeof item.checkVisibility === "function" ? item.checkVisibility() : item.getClientRects().length > 0,
    );

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function onMenuKeyDown(event: KeyboardEvent) {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => {
      event.preventDefault();
      list[(to + list.length) % list.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(list.length - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "Tab") setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          // Closing after a choice: a click anywhere on an item (links navigate on their own).
          onClick={(event) => (event.target as HTMLElement).closest("[role=menuitem]") && setOpen(false)}
          className="absolute top-full right-0 z-50 mt-3 w-[min(19rem,calc(100vw-2rem))] origin-top-right animate-pop rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-(--shadow-card-hover)"
        >
          {children}
        </div>
      )}
    </div>
  );
}

const itemClass =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-caption outline-none transition-colors hover:bg-accent focus-visible:bg-accent";

function MenuIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-[1.5] text-muted-foreground" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/** In-page hashes are plain anchors (the browser scrolls); routes use client navigation. */
function MenuLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const props = { role: "menuitem", tabIndex: -1, className: cn(itemClass, className) } as const;
  return href.startsWith("/#") ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}

const Divider = () => <div role="separator" className="my-1.5 h-px bg-border" />;

/** The page links, for phones, where the header hides them. */
function MobileNav({ nav }: { nav: readonly NavItem[] }) {
  return (
    <div className="md:hidden">
      {nav.map((item) => (
        <MenuLink key={item.href} href={item.href}>
          {item.label}
        </MenuLink>
      ))}
      <Divider />
    </div>
  );
}

function Avatar({ user, size }: { user: AccountMenuProps["user"]; size: string }) {
  const initial = (user.name || user.email).charAt(0).toUpperCase();
  return user.image ? (
    // eslint-disable-next-line @next/next/no-img-element -- provider avatars come from many hosts
    <img src={user.image} alt="" referrerPolicy="no-referrer" className={cn(size, "shrink-0 rounded-full object-cover")} />
  ) : (
    <span aria-hidden="true" className={cn(size, "grid shrink-0 place-items-center rounded-full bg-mint-100 text-caption font-medium text-mint-900")}>
      {initial}
    </span>
  );
}

/** Signed in: only the avatar in the header; who you are, your plan and shortcuts inside. */
export function AccountMenu({ user, plan, courseCount, resume, admin, nav }: AccountMenuProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const access = plan ?? (courseCount > 0 ? `${courseCount} ${courseCount === 1 ? "course" : "courses"}` : "No courses yet");

  async function signOut() {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) return setSigningOut(false);
    // replace() keeps Back from returning to a signed-in page; refresh() drops cached signed-in output.
    router.replace("/");
    router.refresh();
  }

  return (
    <Menu
      label={`Account menu for ${user.name || user.email}`}
      triggerClassName={cn(
        "grid size-9 cursor-pointer place-items-center rounded-full transition-transform duration-300 ease-soft hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        plan && "ring-2 ring-signal ring-offset-2 ring-offset-transparent",
      )}
      trigger={<Avatar user={user} size="size-9" />}
    >
      <div className="flex items-center gap-3 px-3 pt-2.5 pb-3">
        <Avatar user={user} size="size-10" />
        <div className="min-w-0">
          <p className="truncate text-caption font-medium">{user.name}</p>
          <p className="truncate text-micro text-muted-foreground">{user.email}</p>
          <span className={cn("mt-1.5 inline-block rounded-full px-2 py-0.5 text-micro", plan ? "bg-signal text-background" : "bg-muted text-muted-foreground")}>
            {access}
          </span>
        </div>
      </div>

      {resume && (
        <>
          <Divider />
          <MenuLink href={resume.href} className="flex-col items-stretch gap-1.5">
            <span className="flex items-center gap-2 text-micro text-muted-foreground">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 fill-signal">
                <path d="M4.5 3v10l8-5z" />
              </svg>
              Continue: {resume.courseTitle}
            </span>
            <span className="truncate font-medium">{resume.lessonTitle}</span>
            <span className="h-1 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-signal" style={{ width: `${Math.max(4, Math.round(resume.ratio * 100))}%` }} />
            </span>
          </MenuLink>
        </>
      )}

      <Divider />
      <MobileNav nav={nav} />
      <MenuLink href="/#courses">
        <MenuIcon d="M4 6h16M4 12h16M4 18h10" />
        My Courses
      </MenuLink>
      <MenuLink href="/account">
        <MenuIcon d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20a7.5 7.5 0 0 1 15 0" />
        Account &amp; Billing
      </MenuLink>
      {admin && (
        <MenuLink href="/admin">
          <MenuIcon d="M12 3 4 6.5v5c0 4.5 3.4 8 8 9.5 4.6-1.5 8-5 8-9.5v-5z" />
          Admin
        </MenuLink>
      )}
      <Divider />
      <button type="button" role="menuitem" tabIndex={-1} onClick={signOut} disabled={signingOut} className={itemClass}>
        <MenuIcon d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15M10 16l-4-4 4-4M6 12h10" />
        {signingOut ? "Signing Out…" : "Sign Out"}
      </button>
    </Menu>
  );
}

/** Signed out: one Sign In pill, plus a page menu on phones. */
export function SignedOutMenu({ nav }: { nav: readonly NavItem[] }) {
  return (
    <div className="flex items-center gap-2">
      <ButtonLink href="/auth/sign-in" size="sm" className="px-5">
        Sign In
      </ButtonLink>
      <div className="md:hidden">
        <Menu
          label="Site menu"
          triggerClassName="grid size-9 cursor-pointer place-items-center rounded-full border border-current/25"
          trigger={
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.6]" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          }
        >
          {nav.map((item) => (
            <MenuLink key={item.href} href={item.href}>
              {item.label}
            </MenuLink>
          ))}
        </Menu>
      </div>
    </div>
  );
}
