import { topics } from "@/content/landing";
import { Marquee } from "@/components/ui/marquee";
import { SignalSquare } from "@/components/ui/section";

export function TopicsBand() {
  return (
    <Marquee seconds={36} className="py-6 md:py-8">
      {topics.map((topic) => (
        <span key={topic} className="flex items-center gap-10 text-title whitespace-nowrap text-muted-foreground">
          {topic}
          <SignalSquare className="size-2.5" />
        </span>
      ))}
    </Marquee>
  );
}
