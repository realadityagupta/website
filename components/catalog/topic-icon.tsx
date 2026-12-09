import { cn } from "@/lib/utils";

// Line icons for course topics, drawn in the design system's stroke style
// (24px grid, 1.5 stroke). Generic symbols, not language trademarks.
const icons = {
  systems: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
    </>
  ),
  network: (
    <>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="5" cy="18" r="2.2" />
      <circle cx="19" cy="18" r="2.2" />
      <path d="M10.9 6.9 6.1 16M13.1 6.9l4.8 9.1M7.2 18h9.6" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="4" width="16" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="16" height="6.5" rx="1.5" />
      <path d="M7.5 7.25h.01M7.5 16.75h.01M11 7.25h5.5M11 16.75h5.5" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="7" ry="2.5" />
      <path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5" />
    </>
  ),
  browser: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="M3 9h18M6.5 6.75h.01M9 6.75h.01M8.5 14.5l-2 1.75 2 1.75M15.5 14.5l2 1.75-2 1.75" />
    </>
  ),
  tooling: <path d="M14.5 5.5a4 4 0 0 0-5.2 5L4 15.8 8.2 20l5.3-5.3a4 4 0 0 0 5-5.2l-2.6 2.6-2.4-.6-.6-2.4z" />,
  code: <path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" />,
};

type IconName = keyof typeof icons;

const rules: [RegExp, IconName][] = [
  [/rust|systems?|c\+\+|\bc\b|memory|os\b|kernel/i, "systems"],
  [/\bgo\b|golang|distribut|network|microservice/i, "network"],
  [/data ?base|sql|postgres|mongo|redis/i, "database"],
  [/front ?end|react|css|html|javascript|typescript|\bui\b/i, "browser"],
  [/php|back ?end|server|api|node|python|java\b/i, "server"],
  [/tool|devops|docker|git|ci\b|cli/i, "tooling"],
];

/** Picks an icon from the course's topic and title together, most specific rule first. */
export function topicIconName(topic: string, title = ""): IconName {
  const text = `${topic} ${title}`;
  return rules.find(([pattern]) => pattern.test(text))?.[1] ?? "code";
}

export function TopicIcon({ topic, title, className }: { topic: string; title?: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("fill-none stroke-current stroke-[1.5]", className)}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[topicIconName(topic, title)]}
    </svg>
  );
}
