import { ButtonLink } from "@/components/ui/button";
import { Accent, Eyebrow, Section } from "@/components/ui/section";

export function Closing() {
  return (
    <Section aria-label="Get started" className="text-center">
      <Eyebrow icon="rocket" className="justify-center text-muted-foreground">Get Started</Eyebrow>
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
