import { CodeWindow, Tok } from "@/components/ui/code-window";
import { Callout, Connector } from "@/components/ui/hud";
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
  ["Free Previews", "Watch selected lessons with no account."],
  ["Notes and Source", "Written notes and files sit beside each video."],
  ["Picks Up Where You Stopped", "Your place is saved automatically."],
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
          <dl className="mt-8 border-t border-border">
            {features.map(([term, detail]) => (
              <div key={term} className="border-b border-border py-3">
                <dt className="text-caption font-medium">{term}</dt>
                <dd className="text-caption text-muted-foreground">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative lg:pr-24">
          <CodeWindow filename="retry.ts" meta="Lesson preview" lines={sample} highlight={[8]} />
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
