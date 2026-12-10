import { faqs } from "@/content/landing";
import { Disclosure } from "@/components/ui/disclosure";
import { Accent, Eyebrow, Section } from "@/components/ui/section";

export function Faq() {
  return (
    <Section id="faq" glow="center">
      <Eyebrow icon="help" className="justify-center text-muted-foreground">Questions</Eyebrow>
      <h2 className="mt-5 text-center text-title">
        Frequently
        <br />
        <Accent>Asked Questions</Accent>
      </h2>

      <div className="mx-auto mt-10 max-w-3xl space-y-2.5 md:mt-12">
        {faqs.map((faq, index) => (
          <Disclosure key={faq.question} title={faq.question} name="faq" defaultOpen={index === 0}>
            {faq.answer.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Disclosure>
        ))}
      </div>
    </Section>
  );
}
