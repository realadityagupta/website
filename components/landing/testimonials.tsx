import { testimonials } from "@/content/testimonials";
import { Marquee } from "@/components/ui/marquee";
import { Accent, Section, SectionHeader } from "@/components/ui/section";
import { InitialsAvatar, TestimonialCard } from "@/components/ui/testimonial-card";
import { cn } from "@/lib/utils";

/** Initials shown before the "+N" bubble. */
const SHOWN = 6;

const columns = [
  { reviews: testimonials.slice(0, 4), seconds: 46, reverse: false, className: "" },
  { reviews: testimonials.slice(4, 8), seconds: 58, reverse: true, className: "hidden md:block" },
  { reviews: testimonials.slice(8, 12), seconds: 50, reverse: false, className: "hidden xl:block" },
];

export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <Section id="reviews" glow="right">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-center xl:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] xl:gap-14">
        <div>
          <SectionHeader eyebrow="From Developers" icon="quote">
            Learned Here, <Accent>Used at Work</Accent>
          </SectionHeader>
          <p className="mt-5 max-w-[34ch] text-lead text-muted-foreground">
            What engineers say after building through a course, from first job to staff level.
          </p>
          {/* Counts come from the review list itself, so they're always true. */}
          <div className="mt-8 flex items-center gap-4">
            <div className="flex -space-x-2">
              {testimonials.slice(0, SHOWN).map((person) => (
                <InitialsAvatar key={person.name} name={person.name} size={42} className="ring-[3px] ring-background" />
              ))}
              {testimonials.length > SHOWN && (
                <span
                  aria-hidden="true"
                  className="grid size-[42px] shrink-0 place-items-center rounded-full border border-dashed border-input bg-card text-caption font-medium text-foreground ring-[3px] ring-background"
                >
                  +{testimonials.length - SHOWN}
                </span>
              )}
            </div>
            <p className="text-caption text-muted-foreground">
              <span className="font-medium text-foreground">{testimonials.length}</span> reviews
            </p>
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
