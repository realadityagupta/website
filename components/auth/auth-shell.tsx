"use client";

import { useRef, type ReactNode } from "react";
import { Brand } from "@/components/ui/brand";
import { EngravedGlobe } from "@/components/ui/engraved-globe";
import { Node } from "@/components/ui/hud";
import { Eyebrow, Mark, type MarkIcon } from "@/components/ui/section";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const benefits: { text: string; icon: MarkIcon }[] = [
  { text: "Pick up exactly where you left off", icon: "history" },
  { text: "Every course you own in one library", icon: "library" },
  { text: "Free previews, no card needed", icon: "gift" },
];

/**
 * The frame for sign-in and account screens: the hero's globe on one side,
 * a single card on the other. The cursor relights the globe anywhere on the page.
 */
export function AuthShell({ eyebrow, icon, children }: { eyebrow: string; icon: MarkIcon; children: ReactNode }) {
  const mainRef = useRef<HTMLElement>(null);

  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <header className="frame flex h-20 items-center justify-between text-on-page-top">
        <Brand className="text-lead" />
        <ThemeToggle />
      </header>

      <main
        ref={mainRef}
        className="frame grid flex-1 grid-cols-1 content-center items-center gap-12 py-10 lg:grid-cols-2 lg:gap-20 lg:py-6"
      >
        <div className="order-2 lg:order-1">
          <div className="relative mx-auto aspect-square w-full max-w-64 animate-rise sm:max-w-80 lg:max-w-[min(30rem,60vh)] [animation-delay:150ms]">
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

          <ul className="mx-auto mt-10 grid max-w-120 gap-3 text-caption text-on-page-muted sm:grid-cols-3 sm:gap-6">
            {benefits.map((benefit, index) => (
              <li
                key={benefit.text}
                style={{ animationDelay: `${300 + index * 90}ms` }}
                className="flex animate-rise items-start gap-2.5 sm:flex-col"
              >
                <Mark icon={benefit.icon} className="mt-0.5 sm:mt-0" />
                {benefit.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 w-full max-w-sm animate-rise justify-self-center rounded-table border border-border bg-card/80 p-6 shadow-[0_40px_120px_-40px_rgb(0_0_0/0.55)] backdrop-blur-xl md:p-8 lg:order-2">
          <Eyebrow icon={icon} className="text-muted-foreground">{eyebrow}</Eyebrow>
          {children}
        </div>
      </main>
    </div>
  );
}
