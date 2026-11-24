import { Brand } from "@/components/ui/brand";
import { ButtonLink } from "@/components/ui/button";
import { Accent, Eyebrow, Section } from "@/components/ui/section";

export function Closing() {
  return (
    <Section aria-label="Get started" className="pb-56 text-center md:pb-72">
      <Eyebrow className="justify-center text-muted-foreground">Get Started</Eyebrow>
      <h2 className="mt-5 text-display">
        Watch a Lesson First.
        <br />
        <Accent>Then Decide.</Accent>
      </h2>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <ButtonLink href="#courses" prefetch={false}>View Courses</ButtonLink>
        <ButtonLink href="#licenses" prefetch={false} variant="outline">See Licenses</ButtonLink>
      </div>
    </Section>
  );
}

export function SiteFooter() {
  return (
    <footer className="frame mt-auto flex flex-col gap-4 py-10 text-caption text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <Brand className="text-foreground" />
      <nav aria-label="Legal" className="flex gap-6">
        <a href="/terms" className="hover:text-foreground">Terms</a>
        <a href="/privacy" className="hover:text-foreground">Privacy</a>
        <a href="/refunds" className="hover:text-foreground">Refunds</a>
      </nav>
    </footer>
  );
}
