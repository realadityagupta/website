import { steps } from "@/content/landing";
import { Node } from "@/components/ui/hud";
import { Accent, Section, SectionHeader } from "@/components/ui/section";

export function HowItWorks() {
  return (
    <Section glow="left">
      <SectionHeader eyebrow="How It Works">
        From First Lesson <Accent>to Production</Accent>
      </SectionHeader>

      <div className="relative mt-12 lg:mt-16">
        <span aria-hidden="true" className="absolute inset-x-0 top-3 hidden h-px bg-line lg:block" />
        <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {steps.map((step, index) => (
            <li key={step.title}>
              <Node />
              <p className="mt-6 font-mono text-micro text-muted-foreground">Step {index + 1}</p>
              <h3 className="mt-3 text-heading">{step.title}</h3>
              <p className="mt-2 max-w-[28ch] text-body text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
