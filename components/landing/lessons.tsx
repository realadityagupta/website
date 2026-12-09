import { CodeWindow, Tok } from "@/components/ui/code-window";
import { Callout, Connector } from "@/components/ui/hud";
import { IconChip } from "@/components/ui/icon-chip";
import { Reveal } from "@/components/ui/motion";
import { Accent, Section, SectionHeader } from "@/components/ui/section";
import { Stat } from "@/components/ui/stat";

const sample = [
  <>
    <Tok k="keyword">async function</Tok> <Tok k="fn">retry</Tok>&lt;<Tok k="type">T</Tok>&gt;(task: () =&gt; <Tok k="type">Promise</Tok>&lt;<Tok k="type">T</Tok>&gt;, attempts = <Tok k="number">3</Tok>) {"{"}
  </>,
  <>
    {"  "}<Tok k="keyword">for</Tok> (<Tok k="keyword">let</Tok> i = <Tok k="number">1</Tok>; ; i++) {"{"}
  </>,
  <>
    {"    "}<Tok k="keyword">try</Tok> {"{"}
  </>,
  <>
    {"      "}<Tok k="keyword">return await</Tok> <Tok k="fn">task</Tok>();
  </>,
  <>
    {"    "}{"}"} <Tok k="keyword">catch</Tok> (err) {"{"}
  </>,
  <>
    {"      "}<Tok k="keyword">if</Tok> (i === attempts) <Tok k="keyword">throw</Tok> err;
  </>,
  <>
    {"      "}<Tok k="comment">{"// Back off: 200ms, 400ms, 800ms"}</Tok>
  </>,
  <>
    {"      "}<Tok k="keyword">await</Tok> <Tok k="fn">sleep</Tok>(<Tok k="number">2</Tok> ** i * <Tok k="number">100</Tok>);
  </>,
  <>{"    }"}</>,
  <>{"  }"}</>,
  <>{"}"}</>,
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
      <SectionHeader eyebrow="Inside a Lesson">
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
            <CodeWindow filename="retry.ts" meta="Lesson preview" lines={sample} highlight={[8]} />
          </Reveal>
          <Stat
            label="Course Progress"
            value="60%"
            className="mt-4 sm:absolute sm:right-0 sm:-bottom-6 sm:mt-0 sm:w-52 lg:right-4"
          >
            Example of the progress you see as you work through a course.
          </Stat>
        </div>
      </div>
    </Section>
  );
}
