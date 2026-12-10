import { LessonPreview, type Segment } from "@/components/landing/lesson-preview";
import { Callout, Connector } from "@/components/ui/hud";
import { IconChip } from "@/components/ui/icon-chip";
import { Reveal } from "@/components/ui/motion";
import { Accent, Section, SectionHeader } from "@/components/ui/section";

/** The sample lesson code, as text plus syntax colour, so it can be typed out. */
const sample: Segment[][] = [
  [{ t: "async function", k: "keyword" }, { t: " " }, { t: "retry", k: "fn" }, { t: "<" }, { t: "T", k: "type" }, { t: ">(task: () => " }, { t: "Promise", k: "type" }, { t: "<" }, { t: "T", k: "type" }, { t: ">, attempts = " }, { t: "3", k: "number" }, { t: ") {" }],
  [{ t: "  " }, { t: "for", k: "keyword" }, { t: " (" }, { t: "let", k: "keyword" }, { t: " i = " }, { t: "1", k: "number" }, { t: "; ; i++) {" }],
  [{ t: "    " }, { t: "try", k: "keyword" }, { t: " {" }],
  [{ t: "      " }, { t: "return await", k: "keyword" }, { t: " " }, { t: "task", k: "fn" }, { t: "();" }],
  [{ t: "    } " }, { t: "catch", k: "keyword" }, { t: " (err) {" }],
  [{ t: "      " }, { t: "if", k: "keyword" }, { t: " (i === attempts) " }, { t: "throw", k: "keyword" }, { t: " err;" }],
  [{ t: "      " }, { t: "// Back off: 200ms, 400ms, 800ms", k: "comment" }],
  [{ t: "      " }, { t: "await", k: "keyword" }, { t: " " }, { t: "sleep", k: "fn" }, { t: "(" }, { t: "2", k: "number" }, { t: " ** i * " }, { t: "100", k: "number" }, { t: ");" }],
  [{ t: "    }" }],
  [{ t: "  }" }],
  [{ t: "}" }],
];

const features = [
  { term: "Free Previews", detail: "Watch selected lessons with no account.", icon: <path d="M8 5.5v13l10-6.5z" /> },
  {
    term: "Notes and Source",
    detail: "Written notes and files sit beside each video.",
    icon: <path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5" />,
  },
  {
    term: "Picks Up Where You Stopped",
    detail: "Your place is saved automatically.",
    icon: <path d="M12 4.5a7.5 7.5 0 1 0 7.5 7.5M12 8v4l2.5 2M19.5 4.5v4h-4" />,
  },
];

export function Lessons() {
  return (
    <Section id="lessons" glow="right">
      <SectionHeader eyebrow="Inside a Lesson" icon="play">
        Code You Can <Accent>Actually Read</Accent>
      </SectionHeader>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-16">
        <div className="lg:pt-24">
          <div className="relative">
            <Connector from="right" className="absolute bottom-full left-2.75 hidden lg:block" />
            <Callout title="Built Around the Code">
              Lessons pair video with sharp, highlighted code, so you can follow every line at your
              own pace.
            </Callout>
          </div>
          <dl className="mt-8 grid gap-5">
            {features.map(({ term, detail, icon }, index) => (
              <Reveal key={term} delay={index * 80} className="flex items-center gap-4">
                <IconChip className="size-11">{icon}</IconChip>
                <div>
                  <dt className="text-caption font-medium">{term}</dt>
                  <dd className="text-caption text-muted-foreground">{detail}</dd>
                </div>
              </Reveal>
            ))}
          </dl>
        </div>

        <div className="relative lg:pr-24">
          <Reveal>
            <LessonPreview filename="retry.ts" meta="Lesson preview" lines={sample} highlight={[8]} progress={60} />
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
