import { AccountButton } from "@/components/auth/account-button";
import { GlassKeycap } from "@/components/landing/glass-keycap";
import { Brand } from "@/components/ui/brand";
import { BurinHatch } from "@/components/ui/hero-burin-hatch";
import { Callout, Connector, Reticle } from "@/components/ui/hud";
import { Pill } from "@/components/ui/pill";
import { Accent, Eyebrow, Section } from "@/components/ui/section";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { site } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="frame flex h-20 items-center justify-between text-on-page-top">
      <Brand className="text-lead" />
      <nav aria-label="Main" className="hidden items-center gap-7 text-lead font-semibold tracking-tight md:flex lg:gap-11">
        {site.nav.map((item) => (
          <a key={item.href} href={item.href} className="transition-opacity duration-200 hover:opacity-60">
            {item.label}
          </a>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <AccountButton />
        <ThemeToggle />
      </div>
    </header>
  );
}

export function Statement() {
  return (
    <BurinHatch
      eyebrow="Video Lessons · Real Code · Free Previews"
      headline={[
        "Programming Courses,",
        <span key="accent-line">
          Taught <Accent>in Depth</Accent>
        </span>,
      ]}
      subcopy="Follow one instructor from first principles to production code. Watch a lesson free, then decide."
      primaryCta={{ label: "View Courses", href: "#courses" }}
      secondaryCta={{ label: "See Licenses", href: "#licenses" }}
    />
  );
}

export function Approach() {
  return (
    <Section glow="left" aria-label="Our approach">
      <Eyebrow className="text-muted-foreground">Our Approach</Eyebrow>

      <div className="mt-10 grid items-center gap-y-10 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,33rem)_minmax(0,1fr)] lg:grid-rows-[auto_auto]">
        <h2 className="text-title lg:contents">
          <span className="block lg:col-start-1 lg:row-span-2 lg:row-start-1">
            Understand the System.
          </span>{" "}
          <span className="block lg:col-start-3 lg:row-start-1 lg:self-end lg:pb-6 lg:pl-14">
            Then <Accent>Ship It.</Accent>
          </span>
        </h2>

        <div className="relative lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Reticle className="mx-auto max-w-132">
            <GlassKeycap className="w-[58%] animate-float" />
          </Reticle>
          <Pill className="absolute top-[12%] left-0 lg:left-[-6%]">Hands-On Lessons</Pill>
        </div>

        <div className="relative lg:col-start-3 lg:row-start-2 lg:self-start lg:pt-20 lg:pl-34">
          <Connector className="absolute top-0 left-[1.2rem] hidden lg:block" />
          <Callout title="Real Engineering">
            Each course builds working software and explains why it works, so what you learn
            carries over to your own projects.
          </Callout>
        </div>
      </div>
    </Section>
  );
}
