# Design System

The visual language for the whole platform: landing, catalog, course pages, licenses, lesson player, dashboard and admin. Read this before building any page or component.

Reference: [`pinterts.jpg`](./pinterts.jpg). The landing page ([`app/page.tsx`](../app/page.tsx)) is the working example of everything below.

## The idea

A precise instrument in a dark room. Light falls from one corner across deep teal and fades to near-black. Thin geometry measures and annotates the content. Type is light, tight and calm. Nothing is loud, so one bright element always wins.

## Where things live

| Path | Holds |
|---|---|
| `styles/tokens.css` | All colour, type, shape and motion tokens, plus the `frame`, `glass`, `grain` and `field-*` utilities |
| `components/ui/` | Reusable components. Server Components unless they need the browser |
| `components/landing/` | Landing-only sections. Copy this pattern per area, for example `components/catalog/` |
| `content/landing.ts` | Placeholder landing copy, replaced by database data in later phases |
| `lib/site.ts` | Brand name, description, navigation |

## Rules

1. **Use tokens, never raw values.** Write `text-muted-foreground`, not `text-[#a3b8b5]`. If a value is missing, add a token to `styles/tokens.css` first.
2. **One continuous page, never slides.** Sections have no background, border, page number or repeated logo bar. They sit on the shared page surface, and light comes only from `glow`, which fades to nothing on every side.
3. **Mint is a signal, not a fill.** `signal` marks small squares, active states and key data. Large areas use the light fields.
4. **Display type stays light.** Use the `text-display` and `text-title` utilities and do not add bold. Emphasis comes from size and position.
5. **Headings use Title Case.** Body copy uses plain sentences. Avoid marketing superlatives and invented numbers.
6. **Hairlines do the structuring.** Separate content with `border-border` before reaching for cards or shadows.
7. **Only real objects get an edge.** Cards, code windows and images have a 10px radius and controls are full pills. Don't box a whole section. Every section opens with `SectionHeader`, the same way the hero does.
8. **Motion is ambient and slow.** Use the `animate-*` tokens. Reduced-motion users get none, which `globals.css` enforces.

## Colour

Semantic names match shadcn/ui, so shadcn components pick up this theme automatically.

| Token | Use |
|---|---|
| `background`, `foreground` | Page and primary text |
| `card`, `popover`, `muted` | Opaque surfaces |
| `muted-foreground` | Secondary text |
| `primary`, `primary-foreground` | The main action on a surface. Use one per view where possible |
| `accent`, `secondary` | Hover fills and quiet surfaces |
| `border`, `input`, `ring` | Hairlines, stronger control borders, focus |
| `destructive` | Errors and irreversible actions |
| `signal` | The mint accent |
| `line` | Reticles, connectors, rails |
| `glass`, `glass-hover` | Translucent fills. Prefer the `glass` utility |
| `on-page-top`, `on-page`, `on-page-muted` | Text on the page gradient. Use `on-page-top` only in the top 80px |
| `code-*` | Syntax colours |
| `mint-50` to `mint-950` | Fixed ramp for illustrations only |

### Themes

The site is dark-first. `data-theme` on `<html>` sets the theme, and `ThemeToggle` switches and saves it.

Whole sections always follow the page theme, so the page stays one surface. The attribute also works on a single element, which is how course thumbnails stay dark inside a light page.

Always check new work in both themes.

### Light fields

| Utility | Use |
|---|---|
| `field-page` | Vertical wash behind the top of a page. Put on the page wrapper with `bg-no-repeat`, `grain`, `relative`, `isolate` and `overflow-clip` |
| `glow` | Soft ambient light behind a section. Set it with `Section`'s `glow` prop, alternating sides down the page |
| `field-corner-left`, `field-corner-right` | Small contained art only, such as thumbnails |
| `surface-card` | The one card surface: card fill, hairline, layered `--shadow-card`, lifts 4px on hover to `--shadow-card-hover`. Use `rounded-2xl` with it |
| `spotlight` | A soft light that follows the cursor across a card. Needs `trackSpotlight` on `onPointerMove`, or use `<Spotlight>` |
| `reveal` | Rises into view on first scroll. Use through `<Reveal>`; stagger rows with `delay` in steps of about 90ms |

Cards follow one recipe: `surface-card` + `spotlight`, an `IconChip` or topic icon as the mark, a small mono label, a large title, at most two lines of muted text, and one primary action. Motion is off for reduced-motion users (globals.css).

Use `overflow-clip`, not `overflow-hidden`, on the page wrapper, because `hidden` stops sticky elements working.

## Type

Geist for interface and display, Geist Mono for code, filenames and eyebrows. Instrument Serif italic (`font-accent`, coloured `text-on-page-accent`) marks one phrase per section heading through `Accent`, and is never used in body text.

| Utility | Size | Use |
|---|---|---|
| `text-display` | 44 to 88px | Page statement, prices |
| `text-hero` | 44 to 80px | A statement sharing its row with art |
| `text-title` | 32 to 56px | Section headings |
| `text-heading` | 22px | Card and sub-section headings |
| `text-lead` | 17px | Introductions |
| `text-body` | 15px | Default |
| `text-caption` | 13px | Tables, buttons, metadata |
| `text-micro` | 11px | Panel bars and captions only |

## Space and shape

- Page width: the `frame` utility (88rem with responsive gutters).
- Section rhythm: `py-16 md:py-24`, built into `Section`.
- Headings align to the left edge of `frame`. Pricing, FAQ and the closing call to action are centred, because they're decision points.
- Radii: `rounded-[10px]` for cards and windows, `rounded-table` (14px) for table headers, `rounded-full` for controls.

## Components

Each visual motif in the reference has one component.

| Reference motif | Component | File |
|---|---|---|
| Colour and mood of the slides, without the slide edges | `Section` with `glow` | `ui/section.tsx` |
| Small label over a title, led by a mark icon | `Eyebrow`, `SectionHeader` (both take `icon`) | `ui/section.tsx` |
| Italic emphasis in a heading | `Accent` | `ui/section.tsx` |
| Mint mark icon (replaced the plain mint square) | `Mark`, and `Eyebrow`'s required `icon` (a name from `markIcons`, Lucide) | `ui/section.tsx` |
| Concentric targeting geometry | `Reticle` | `ui/hud.tsx` |
| Glowing point | `Node` | `ui/hud.tsx` |
| Chamfered elbow line | `Connector` | `ui/hud.tsx` |
| Node, title and text | `Callout` | `ui/hud.tsx` |
| Timeline line | `Rail` | `ui/hud.tsx` |
| Dot-and-label tag | `Pill` | `ui/pill.tsx` |
| Glass readout, "60%" | `Stat` | `ui/stat.tsx` |
| Pipeline table | `DataTable` | `ui/data-table.tsx` |
| Planet limb | `Eclipse` | `ui/eclipse.tsx` |
| Tinted thumbnail | `Plate` | `ui/plate.tsx` |

Added for this product:

| Component | Use | File |
|---|---|---|
| `Button`, `ButtonLink` | Variants `primary`, `glass`, `outline`, `link`. Sizes `sm`, `md`, `lg` | `ui/button.tsx` |
| `CodeWindow`, `Tok` | All code display | `ui/code-window.tsx` |
| `Brand` | Logo and name | `ui/brand.tsx` |
| `ThemeToggle` | Dark and light switch | `ui/theme-toggle.tsx` |
| `Library` | Signed-in learner's courses above the catalog: wide cards with progress ring, next lesson, one action | `landing/library.tsx` |
| `PlanFinder` | Two questions, live prices, the cheapest plan with animated cost bars, and "Every plan includes" | `landing/plan-finder.tsx` |
| `Spotlight`, `Reveal` | The card surface with cursor light, and the scroll reveal | `ui/motion.tsx` |
| `IconChip` | Rounded square holding a 24px line icon: the mark on steps and feature cards | `ui/icon-chip.tsx` |
| `TopicIcon` | Line icon picked from a course's topic and title (systems, network, server, database, browser, tooling, code) | `catalog/topic-icon.tsx` |
| `EngravedGlobe` | The line-engraved globe on its own, relit and spun by the cursor. Used by the hero and the sign-in screens | `ui/engraved-globe.tsx` |
| `BurinHatch` | Page-opening statement with an engraved globe that follows the cursor. Landing hero only | `ui/hero-burin-hatch.tsx` |
| `CourseCatalog` | Search, filters, course cards and compare. Reuse on the `/courses` page. See [COURSE_CATALOG.md](./COURSE_CATALOG.md) | `catalog/course-catalog.tsx` |
| `Field`, `Input`, `Textarea`, `Select`, `Card` | Forms and grouped surfaces in working screens such as the admin | `ui/field.tsx` |
| `Badge` | Small status labels, with a dot so status isn't colour alone | `ui/badge.tsx` |
| `LessonVideo` | ImageKit's video player with server signing and progress saving | `course/lesson-video.tsx` |
| `Curriculum`, `ProgressBar` | Course outline with progress, as an accordion or a compact sidebar list | `course/curriculum.tsx` |
| `LessonNotes` | Lesson Markdown with highlighted code. Never renders raw HTML | `course/lesson-notes.tsx` |
| `Marquee` | Endless scroll on either axis, pauses on hover | `ui/marquee.tsx` |
| `TestimonialCard`, `Avatar` | Reviews and people | `ui/testimonial-card.tsx` |
| `Disclosure` | Pill question rows that open into a card. Give rows the same `name` for one-at-a-time | `ui/disclosure.tsx` |

Clickable elements get a pointer cursor from a global rule in `app/globals.css`, so components don't need `cursor-pointer`.

### Where to use the signature pieces

`Reticle`, `Eclipse`, `Connector` and `Rail` are for marketing and moments of arrival, such as a landing hero, a course sales header or a purchase confirmation. Use at most one `Reticle` per page. `Eclipse` closes a page: it sits at the bottom of the page wrapper, behind the final call to action and the footer.

Working screens (lesson player, dashboard, admin) stay quiet: `field-page` or a plain background, hairlines, `DataTable`, `Stat`, `Button`, `CodeWindow`.

## Page recipes

**Marketing page:** a `field-page` wrapper, then the header, a statement, and a run of `Section`s, each opening with `SectionHeader`. Alternate `glow` sides for rhythm, and end on `SiteFooter` (`components/site/footer.tsx`), whose faint edge-to-edge wordmark closes the page.

**App page:** a `field-page` wrapper, the header, a `text-title` heading, and content directly on the background, divided by hairlines.

## Code display

Lessons render with Shiki. Use its `css-variables` theme and map its variables to the `--code-*` tokens, so highlighting follows the theme with no extra work. `Tok` is for short hand-written samples only.

## Working with shadcn/ui

When shadcn is installed, keep the existing `components/ui/button.tsx` rather than letting the CLI overwrite it. Letting it replace `lib/utils.ts` is fine, since the `cn` signature stays compatible. Check each added component against the rules above, in particular radii and bold headings.

## Before finishing a new page

- It uses tokens only, with no raw colours or font sizes.
- It works in dark and light themes.
- It works at 390px, 820px and 1440px with no clipped content.
- Focus rings are visible and interactive elements are reachable by keyboard.
- Decorative art has `aria-hidden`.

## Icons

Use **Lucide** (`lucide-react`) line icons at `strokeWidth` 1.5 (2 for the small marks). Eyebrows and small labels take a mark icon by name from `markIcons` in `ui/section.tsx`, chosen to mean something (for example `play` for lessons and `scale` for legal). Add new names there instead of drawing ad-hoc squares or dots. Icons beside text are decorative (`aria-hidden`), because the text carries the meaning.

## Header

`SiteHeader` (`components/site/sticky-header.tsx`) stays on screen. It's full and transparent at the top, and becomes a compact frosted pill once you scroll. On the landing page, the link for the section in view is highlighted. Anything else that's sticky must sit below it (`top-[5.25rem]` or lower), and `[id]` targets get `scroll-margin-top: 6rem` in `globals.css`.
