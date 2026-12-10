"use client";

import { useRef, useState } from "react";
import {
  CatalogFilters,
  type FacetGroup,
} from "@/components/catalog/catalog-filters";
import { CompareDialog } from "@/components/catalog/compare-dialog";
import { CourseCard } from "@/components/catalog/course-card";
import { Reveal } from "@/components/ui/motion";
import { SearchBox } from "@/components/catalog/search-box";
import { Button } from "@/components/ui/button";
import type { CatalogCourse } from "@/content/catalog";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6;
const MAX_COMPARE = 3;

const facets = [
  { key: "topic", label: "Topic" },
  { key: "level", label: "Skill Level" },
  { key: "price", label: "Price" },
  { key: "format", label: "Format" },
] as const;

type FacetKey = (typeof facets)[number]["key"];
type Selected = Record<FacetKey, string[]>;

const noFilters: Selected = { topic: [], level: [], price: [], format: [] };

function facetValue(course: CatalogCourse, key: FacetKey) {
  return key === "price" ? (course.price === 0 ? "Free" : "Paid") : course[key];
}

function matchesQuery(course: CatalogCourse, query: string) {
  const haystack =
    `${course.title} ${course.outcome} ${course.topic}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

/** Options match any within a group, and every group must match. */
function matchesFacets(
  course: CatalogCourse,
  selected: Selected,
  skip?: FacetKey,
) {
  return facets.every(
    ({ key }) =>
      key === skip ||
      selected[key].length === 0 ||
      selected[key].includes(facetValue(course, key)),
  );
}

const ORDERED = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Free",
  "Paid",
  "Self-paced",
  "Live",
];

export function CourseCatalog({ courses }: { courses: CatalogCourse[] }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected>(noFilters);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const searched = query.trim()
    ? courses.filter((course) => matchesQuery(course, query.trim()))
    : courses;
  const results = searched.filter((course) => matchesFacets(course, selected));
  const visible = results.slice(0, limit);
  const remaining = results.length - visible.length;
  const compared = courses.filter((course) => compareIds.includes(course.id));
  const activeFilters = Object.values(selected).flat().length;

  // Each group's counts ignore that group, so options stay combinable.
  const groups: FacetGroup[] = facets.map(({ key, label }) => {
    const values = [
      ...new Set(courses.map((course) => facetValue(course, key))),
    ].sort((a, b) => ORDERED.indexOf(a) - ORDERED.indexOf(b));
    const pool = searched.filter((course) =>
      matchesFacets(course, selected, key),
    );
    return {
      key,
      label,
      options: values.map((value) => ({
        value,
        count: pool.filter((course) => facetValue(course, key) === value)
          .length,
      })),
    };
  });

  const needle = query.trim().toLowerCase();
  const suggestions = needle
    ? [
        ...new Set([
          ...courses.map((course) => course.topic),
          ...courses.map((course) => course.title),
        ]),
      ]
        .filter(
          (text) =>
            text.toLowerCase().includes(needle) &&
            text.toLowerCase() !== needle,
        )
        .slice(0, 6)
    : [];

  function search(value: string) {
    setQuery(value);
    setLimit(PAGE_SIZE);
  }

  function toggleFacet(key: string, value: string) {
    const facet = key as FacetKey;
    setSelected((current) => ({
      ...current,
      [facet]: current[facet].includes(value)
        ? current[facet].filter((v) => v !== value)
        : [...current[facet], value],
    }));
    setLimit(PAGE_SIZE);
  }

  function clearFilters() {
    setSelected(noFilters);
    setLimit(PAGE_SIZE);
  }

  function toggleCompare(id: string) {
    setCompareIds((current) =>
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id],
    );
  }

  return (
    <div className="mt-10">
      <div className="sticky top-[5.25rem] z-30 flex items-center gap-3 rounded-full border border-border bg-background/85 p-1.5 backdrop-blur-xl">
        <SearchBox value={query} onChange={search} suggestions={suggestions} />
        <p
          aria-live="polite"
          className="hidden shrink-0 pr-4 text-caption text-muted-foreground sm:block"
        >
          {results.length} {results.length === 1 ? "course" : "courses"}
        </p>
        <Button
          variant="outline"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
          className="shrink-0 lg:hidden"
        >
          Filters{activeFilters > 0 && ` (${activeFilters})`}
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
        <aside
          aria-label="Filter courses"
          className={cn(
            "lg:sticky lg:top-24 lg:block lg:self-start",
            !filtersOpen && "hidden",
          )}
        >
          <CatalogFilters
            groups={groups}
            selected={selected}
            onToggle={toggleFacet}
            onClear={clearFilters}
          />
        </aside>

        <div>
          {visible.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((course, index) => (
                <Reveal key={course.id} delay={(index % 3) * 90}>
                  <CourseCard
                    course={course}
                    index={index}
                    compared={compareIds.includes(course.id)}
                    compareDisabled={
                      !compareIds.includes(course.id) &&
                      compareIds.length >= MAX_COMPARE
                    }
                    onToggleCompare={() => toggleCompare(course.id)}
                  />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="rounded-[10px] border border-border px-6 py-16 text-center">
              <p className="text-heading">No courses match</p>
              <p className="mt-2 text-body text-muted-foreground">
                Try fewer filters or a broader search.
              </p>
              <Button
                variant="outline"
                className="mt-6"
                onClick={() => {
                  clearFilters();
                  search("");
                }}
              >
                Reset Search
              </Button>
            </div>
          )}

          {remaining > 0 && (
            <div className="mt-6 flex justify-center">
              <Button
                variant="outline"
                onClick={() => setLimit((n) => n + PAGE_SIZE)}
              >
                Show {Math.min(remaining, PAGE_SIZE)} More
              </Button>
            </div>
          )}

          {compared.length > 0 && (
            <div className="sticky bottom-4 z-30 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-input bg-popover/90 p-3 pl-4 text-popover-foreground backdrop-blur-xl">
              <p className="min-w-0 text-caption">
                <span className="font-medium">
                  {compared.length} of {MAX_COMPARE} selected.
                </span>{" "}
                <span className="text-muted-foreground">
                  {compared.length < 2
                    ? "Pick at least one more."
                    : compared.map((c) => c.glyph).join(", ")}
                </span>
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCompareIds([])}
                >
                  Clear
                </Button>
                <Button
                  size="sm"
                  disabled={compared.length < 2}
                  onClick={() => dialogRef.current?.showModal()}
                >
                  Compare
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <CompareDialog dialogRef={dialogRef} courses={compared} />
    </div>
  );
}
