"use client";

import { useRef, type ReactNode } from "react";
import { Brand } from "@/components/ui/brand";
import { EngravedGlobe } from "@/components/ui/engraved-globe";
import { Node } from "@/components/ui/hud";
import { Eyebrow, SignalSquare } from "@/components/ui/section";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const benefits = [
  "Pick up exactly where you left off",
  "Every course you own in one library",
  "Free previews, no card needed",
];

/**
 * The frame for sign-in and account screens: the hero's globe on one side,
 * a single card on the other. The cursor relights the globe anywhere on the page.
 */
export function AuthShell({ eyebrow, children }: { eyebrow: string; children: ReactNode }) {
  const mainRef = useRef<HTMLElement>(null);

  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <header className="frame flex h-20 items-center justify-between text-on-page-top">
        <Brand className="text-lead" />
        <ThemeToggle />
      </header>

      <main
        ref={mainRef}
        className="frame grid flex-1 grid-cols-1 items-center gap-12 py-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16"
      >
        <div className="order-2 lg:order-1">
          <div className="relative mx-auto aspect-square w-full max-w-72 animate-rise sm:max-w-96 lg:max-w-136 [animation-delay:150ms]">
            <span
              aria-hidden="true"
              className="absolute -inset-[12%] -z-10 animate-breathe bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--field-glow)_30%,transparent),transparent)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-[1%] animate-spin-slow rounded-full border border-line/40"
            >
              <Node className="absolute top-0 left-1/2 -translate-1/2" />
            </div>
            <EngravedGlobe trackRef={mainRef} className="size-full text-on-page" />
          </div>

          <ul className="mx-auto mt-10 grid max-w-136 gap-3 text-caption text-on-page-muted sm:grid-cols-3 sm:gap-6">
            {benefits.map((benefit, index) => (
              <li
                key={benefit}
                style={{ animationDelay: `${300 + index * 90}ms` }}
                className="flex animate-rise items-start gap-2.5 sm:flex-col"
              >
                <SignalSquare className="mt-1 size-2 sm:mt-0" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 w-full max-w-md animate-rise justify-self-center rounded-table border border-border bg-card/80 p-6 shadow-[0_40px_120px_-40px_rgb(0_0_0/0.55)] backdrop-blur-xl md:p-10 lg:order-2 lg:justify-self-end">
          <Eyebrow className="text-muted-foreground">{eyebrow}</Eyebrow>
          {children}
        </div>
      </main>
    </div>
  );
}
