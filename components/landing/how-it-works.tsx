import { steps } from "@/content/landing";
import { IconChip } from "@/components/ui/icon-chip";
import { Reveal, Spotlight } from "@/components/ui/motion";
import { Accent, Section, SectionHeader } from "@/components/ui/section";

// One line icon per step, in step order.
const stepIcons = [
  <path key="preview" d="M8 5.5v13l10-6.5z" />,
  <path key="license" d="M12 3 3.5 7.5 12 12l8.5-4.5zM3.5 12 12 16.5l8.5-4.5M3.5 16.5 12 21l8.5-4.5" />,
  <path key="build" d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" />,
  <path key="ship" d="M5 19c1-3.5 3-6 6-7.5M14 4c3 0 6 3 6 6-2.5 3.5-5.5 5.5-9 6.5l-3.5-3.5C8.5 9.5 10.5 6.5 14 4ZM15 9h.01" />,
];

export function HowItWorks() {
  return (
    <Section glow="left">
      <SectionHeader eyebrow="How It Works" icon="route">
        From First Lesson <Accent>to Production</Accent>
      </SectionHeader>

      <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.title}>
            <Reveal delay={index * 90} className="h-full">
              <Spotlight className="h-full rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <IconChip>{stepIcons[index]}</IconChip>
                  <span className="font-mono text-micro tracking-[0.16em] text-muted-foreground">0{index + 1}</span>
                </div>
                <h3 className="mt-8 text-heading">{step.title}</h3>
                <p className="mt-2 text-body text-muted-foreground">{step.text}</p>
              </Spotlight>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}
