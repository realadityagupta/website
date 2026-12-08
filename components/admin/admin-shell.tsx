import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Brand } from "@/components/ui/brand";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import type { CurrentUser } from "@/lib/auth/user";

/** Sidebar on large screens, top bar on small ones. Content sits on the shared page wash. */
export function AdminShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <div className="field-page grain relative isolate flex min-h-full flex-1 flex-col overflow-clip bg-no-repeat lg:flex-row">
      <aside className="flex flex-col gap-6 border-b border-border px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0 lg:px-5 lg:py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-on-page-top">
            <Brand className="text-lead" />
            <span className="rounded-full border border-current/25 px-2 py-0.5 font-mono text-micro tracking-[0.14em] uppercase">
              Admin
            </span>
          </div>
          <ThemeToggle className="text-on-page-top lg:hidden" />
        </div>
        <AdminNav />
        <div className="mt-auto hidden space-y-4 lg:block">
          <Link href="/" className="block px-4 text-caption text-muted-foreground hover:text-foreground">
            ← View site
          </Link>
          <div className="rounded-table border border-border bg-card/60 p-4">
            <p className="truncate text-caption font-medium">{user.name}</p>
            <p className="truncate text-micro text-muted-foreground">{user.email}</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1">
                <SignOutButton />
              </div>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8 lg:px-12 lg:py-12">{children}</main>
    </div>
  );
}
