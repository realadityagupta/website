# Course Catalog

The searchable course catalog in `components/catalog/`. It currently sits in the landing page's `#courses` section and can be placed on a `/courses` page unchanged, with that page supplying the `h1`.

## Layout

```text
+--------------------------------------------------------------+
| Eyebrow                                                      |
| Section heading (h2)                                         |
| [ Search, with suggestions ........ ] 9 courses  [Filters]*  |  <- sticky
+----------------+---------------------------------------------+
| Filters        | +-----------+ +-----------+ +-----------+   |
| Topic          | | Thumbnail | | ...       | | ...       |   |
| Skill Level    | | Tag  Cmp  | |           | |           |   |
| Price          | | Title     | |           | |           |   |
| Format         | | Outcome   | |           | |           |   |
| (sticky)       | | Rating ●● | |           | |           |   |
|                | | Stats     | |           | |           |   |
|                | | Instructor| |           | |           |   |
|                | | $25  ~$39~| |           | |           |   |
|                | | [Preview] [Enroll]      | |           |   |
|                | | Guarantee | |           | |           |   |
|                | +-----------+ +-----------+ +-----------+   |
|                |            [ Show 3 More ]                  |
|                | [ 2 of 3 selected    Clear  Compare ]       |  <- sticky
+----------------+---------------------------------------------+
* Below 1024px, the Filters button opens the list above the grid.
  Cards: 1 column on phones, 2 on tablets, 3 from 1280px.
```

## Behaviour

- Options within a filter group match any. Different groups must all match.
- Each option's count ignores its own group, so counts show what ticking it would give.
- Compare holds up to three courses and opens in a native `<dialog>`.
- Six cards show first. "Show More" reveals the next six, and changing a search or filter returns to six.

## Before launch: replace the sample data

Everything in `content/catalog.ts` is invented. Each of these needs real backing before the page is public:

| Field | Requirement |
|---|---|
| `rating` | Calculated from real reviews, or left out |
| `studentAvatars` | Real students who agreed to appear, or an empty list |
| `originalPrice` | A price the course was really sold at |
| `urgency` | From a real sale deadline or a real seat count, or left out |
| `guarantee` | Must match your published refund policy, which `Plan.md` lists as undecided |
| `format: "Live"`, `price: 0` | V1 in `Plan.md` has neither live cohorts nor free courses. Remove the filter options if that stays true |

## Backend checklist

- [ ] Add the missing fields to Drizzle `courses`: `outcome`, `topic`, `level`, `format`, `hours`, `lessonCount`, `glyph`, `thumbnailUrl`.
- [ ] Add `originalPrice` only if sale history is stored to support it.
- [ ] Add reviews (table, write path, aggregate) if ratings are kept.
- [ ] Write `getCatalogCourses()` in `modules/courses/queries.ts`, returning `CatalogCourse[]` for Published courses only, cached with `"use cache"` and a tag that admin changes revalidate.
- [ ] Pass the result to `<CourseCatalog courses={...} />` from a Server Component.
- [ ] Move search and filters to the server, with the state in the URL, once the catalog passes about 50 courses.
- [ ] Create the routes the cards link to: `/courses/[slug]` and `/courses/[slug]/preview`.
- [ ] Add the ImageKit host to `images.remotePatterns` before setting `thumbnailUrl`.
- [ ] Show an "Owned" state instead of the price from entitlements, in a separate Suspense boundary that is never cached.
- [ ] Add `Course` JSON-LD on sales pages, including `aggregateRating` only when it comes from real reviews.
