import { Closing, SiteFooter } from "@/components/landing/closing";
import { Courses } from "@/components/landing/courses";
import { Faq } from "@/components/landing/faq";
import { Approach, SiteHeader, Statement } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Lessons } from "@/components/landing/lessons";
import { Licenses } from "@/components/landing/licenses";
import { Testimonials } from "@/components/landing/testimonials";
import { TopicsBand } from "@/components/landing/topics-band";
import { Eclipse } from "@/components/ui/eclipse";

export default function Home() {
  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <SiteHeader />
      <main>
        <Statement />
        <TopicsBand />
        <Approach />
        <Lessons />
        <HowItWorks />
        <Courses />
        <Testimonials />
        <Licenses />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
      <Eclipse className="top-[calc(100%-19rem)] md:top-[calc(100%-22rem)]" />
    </div>
  );
}
