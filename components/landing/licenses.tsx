import { GlassCoin } from "@/components/landing/glass-coin";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Accent, Section, SignalSquare } from "@/components/ui/section";
import { licenseComparison, licenses, purchaseAssurances } from "@/content/landing";
import { cn } from "@/lib/utils";

const icons = {
  single: <path d="M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  all: <path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" />,
  lifetime: (
    <path d="M12 12c-1.8-2.6-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.7-1.4 5.5-4Zm0 0c1.8 2.6 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.7 1.4-5.5 4Z" />
  ),
};

function CheckMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={cn("size-3 fill-none stroke-current stroke-[1.5]", className)}
    >
      <path d="m2 6.5 2.6 2.5L10 3.2" />
    </svg>
  );
}

type Row = (typeof licenseComparison)[number];

function Included({ value }: { value: Row["all"] }) {
  if (typeof value === "string") return <>{value}</>;
  return value ? (
    <>
      <CheckMark className="size-3.5 text-signal" />
      <span className="sr-only">Included</span>
    </>
  ) : (
    <>
      <span aria-hidden="true" className="block h-px w-3 bg-line" />
      <span className="sr-only">Not included</span>
    </>
  );
}

const planColumn = "w-[20%] md:w-44 max-md:px-2!";

const columns: Column<Row>[] = [
  { header: "What's Included", cell: (row) => row.feature },
  { header: "Single", className: planColumn, cell: (row) => <Included value={row.single} /> },
  { header: "All-Access", className: planColumn, cell: (row) => <Included value={row.all} /> },
  { header: "Lifetime", className: planColumn, cell: (row) => <Included value={row.lifetime} /> },
];

export function Licenses() {
  return (
    <Section id="licenses" glow="center">
      <GlassCoin className="mx-auto w-40 md:w-48" />

      <div className="mt-2 flex items-center justify-center gap-4 font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">
        <span aria-hidden="true" className="h-px w-16 bg-linear-to-r from-transparent to-line md:w-32" />
        <SignalSquare className="size-2" />
        Pricing
        <SignalSquare className="size-2" />
        <span aria-hidden="true" className="h-px w-16 bg-linear-to-l from-transparent to-line md:w-32" />
      </div>
      <h2 className="mt-5 text-center text-title">
        One Course, or <Accent>All of Them</Accent>
      </h2>
      <p className="mx-auto mt-4 max-w-[52ch] text-center text-lead text-muted-foreground">
        Every license includes the full lesson experience: video, written notes, readable code,
        downloads and saved progress. Choose how much of the catalog you want.
      </p>

      <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {licenses.map((license) => (
          <article
            key={license.id}
            data-theme={license.featured ? "dark" : undefined}
            className={cn(
              "flex flex-col rounded-table border p-6 text-foreground md:p-8",
              license.featured
                ? "field-corner-right border-line [--field-size:130%_95%]"
                : "border-border bg-card/75 backdrop-blur-md",
            )}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-6 fill-none stroke-current stroke-[1.25]"
              strokeLinejoin="round"
            >
              {icons[license.icon as keyof typeof icons]}
            </svg>

            <h3 className="mt-6 text-heading">{license.name}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-display">{license.price}</span>
              {license.badge && (
                <span className="rounded-md bg-mint-100 px-2 py-1 text-micro font-medium text-mint-900">
                  {license.badge}
                </span>
              )}
            </div>
            <p className="mt-1 text-caption text-muted-foreground">{license.period}</p>

            <p className="mt-6 text-lead tracking-tight">{license.audience}</p>
            <p className="mt-5 text-caption font-medium">{license.intro}</p>

            <ul className="mt-4 mb-8 flex-1 space-y-3 text-caption text-muted-foreground">
              {license.features.map((feature) => (
                <li key={feature} className="flex gap-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-[5px] border border-border bg-glass text-foreground">
                    <CheckMark />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>

            <ButtonLink
              href={license.href}
              prefetch={false}
              variant={license.featured ? "primary" : "outline"}
            >
              {license.cta}
            </ButtonLink>
          </article>
        ))}
      </div>

      <dl className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {purchaseAssurances.map((item) => (
          <div key={item.title} className="text-center">
            <dt className="text-caption font-medium">{item.title}</dt>
            <dd className="mt-1 text-caption text-muted-foreground">{item.text}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-20 text-center text-heading">Compare Every Detail</h3>
      <DataTable
        caption="Everything included in each license"
        className="mt-8"
        columns={columns}
        rows={licenseComparison}
        rowKey={(row) => row.feature}
      />
    </Section>
  );
}
