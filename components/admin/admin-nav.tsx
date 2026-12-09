"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

const items = [
  {
    href: "/admin",
    label: "Overview",
    icon: <path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />,
  },
  {
    href: "/admin/courses",
    label: "Courses",
    icon: <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v14H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20M8 8h8" />,
  },
  {
    href: "/admin/pricing",
    label: "Pricing",
    icon: <path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3" />,
  },
];

const isActive = (href: string, pathname: string | null) =>
  pathname !== null && (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="flex gap-1 lg:flex-col">
      {items.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-full px-4 py-2.5 text-caption font-medium transition-colors duration-200",
              active ? "bg-glass-hover text-foreground" : "text-muted-foreground hover:bg-glass hover:text-foreground",
            )}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.5]">
              {item.icon}
            </svg>
            {item.label}
            {active && <span aria-hidden="true" className="ml-auto hidden size-1.5 bg-signal lg:block" />}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}

/**
 * The layout can render before the URL below it is known (Cache Components:
 * pages under /admin/courses/[courseId] have params resolved at request time).
 * Reading the pathname inside its own Suspense boundary keeps the server from
 * guessing the active item, so server and browser can't disagree. The fallback
 * shows the same links, just without the highlight.
 */
export function AdminNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <ActiveNav />
    </Suspense>
  );
}
