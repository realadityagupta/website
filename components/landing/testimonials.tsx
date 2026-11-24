import { testimonials } from "@/content/testimonials";
import { Marquee } from "@/components/ui/marquee";
import { Accent, Section, SectionHeader } from "@/components/ui/section";
import { Avatar, TestimonialCard } from "@/components/ui/testimonial-card";
import { cn } from "@/lib/utils";

const columns = [
  { reviews: testimonials.slice(0, 4), seconds: 46, reverse: false, className: "" },
  { reviews: testimonials.slice(4, 8), seconds: 58, reverse: true, className: "hidden md:block" },
  { reviews: testimonials.slice(8, 12), seconds: 50, reverse: false, className: "hidden xl:block" },
];

export function Testimonials() {
  return (
    <Section id="reviews" glow="right">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-center xl:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] xl:gap-14">
        <div>
          <SectionHeader eyebrow="From Developers">
            Learned Here, <Accent>Used at Work</Accent>
          </SectionHeader>
          <p className="mt-5 max-w-[34ch] text-lead text-muted-foreground">
            What engineers say after building through a course, from first job to staff level.
          </p>
          <div className="mt-8 flex -space-x-2.5">
            {testimonials.slice(0, 6).map((person) => (
              <Avatar
                key={person.name}
                src={person.avatar}
                name=""
                size={44}
                className="border-2 border-background"
              />
            ))}
          </div>
        </div>

        <div className="grid h-[32rem] grid-cols-1 gap-4 md:grid-cols-2 lg:h-[42rem] xl:grid-cols-3">
          {columns.map((column, index) => (
            <Marquee
              key={index}
              axis="y"
              seconds={column.seconds}
              reverse={column.reverse}
              className={cn("h-full", column.className)}
            >
              {column.reviews.map((review) => (
                <TestimonialCard key={review.name} {...review} />
              ))}
            </Marquee>
          ))}
        </div>
      </div>
    </Section>
  );
}
