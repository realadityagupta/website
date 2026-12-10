"use client";

import { useRef, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { EngravedGlobe } from "@/components/ui/engraved-globe";
import { Eyebrow, type MarkIcon } from "@/components/ui/section";

// The landing hero: statement, calls to action and the engraved globe.
// Adapted from the 21st.dev "hero-burin-hatch" component.

export interface BurinHatchCta {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface BurinHatchProps {
  /** Mono label above the headline. */
  eyebrow?: string;
  /** The mark icon beside the eyebrow. */
  eyebrowIcon?: MarkIcon;
  /** One line per array entry. */
  headline: ReactNode | ReactNode[];
  subcopy?: string;
  primaryCta: BurinHatchCta;
  secondaryCta?: BurinHatchCta;
  /** Accessible description of the globe. */
  plateLabel?: string;
  className?: string;
}

const secondaryClasses = "border-on-page/35 text-on-page";

function Cta({
  cta,
  variant,
  className,
}: {
  cta: BurinHatchCta;
  variant: "primary" | "outline";
  className?: string;
}) {
  return cta.href ? (
    <ButtonLink
      href={cta.href}
      prefetch={false}
      onClick={cta.onClick}
      variant={variant}
      className={className}
    >
      {cta.label}
    </ButtonLink>
  ) : (
    <Button onClick={cta.onClick} variant={variant} className={className}>
      {cta.label}
    </Button>
  );
}

export function BurinHatch({
  eyebrow,
  eyebrowIcon = "code",
  headline,
  subcopy,
  primaryCta,
  secondaryCta,
  plateLabel = "An engraved globe drawn in fine lines, turning slowly and catching the light.",
  className = "",
}: BurinHatchProps) {
  const rootRef = useRef<HTMLElement>(null);

  const headlineLines = Array.isArray(headline) ? headline : [headline];


  return (
    <section
      ref={rootRef}
      data-hero="burin"
      className={`frame relative isolate grid grid-cols-1 items-center gap-8 pt-8 pb-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-0 lg:pt-0 lg:pb-8 ${className}`}
    >
      <div className="relative z-10">
        {eyebrow && (
          <Eyebrow icon={eyebrowIcon} className="animate-rise text-on-page">{eyebrow}</Eyebrow>
        )}
        <h1 className="mt-6 animate-rise text-hero text-on-page [animation-delay:60ms]">
          {headlineLines.map((line, i) => (
            <span key={i} className="block lg:whitespace-nowrap">
              {line}
            </span>
          ))}
        </h1>
        {subcopy && (
          <p className="mt-7 max-w-md animate-rise text-lead text-on-page-muted [animation-delay:120ms]">
            {subcopy}
          </p>
        )}
        <div className="mt-8 flex animate-rise flex-wrap items-center gap-3 [animation-delay:180ms]">
          <Cta cta={primaryCta} variant="primary" />
          {secondaryCta && (
            <Cta
              cta={secondaryCta}
              variant="outline"
              className={secondaryClasses}
            />
          )}
        </div>
      </div>

      <div className="relative h-80 w-full sm:h-104 lg:h-140">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--field-glow)_26%,transparent),transparent)]"
        />
        <EngravedGlobe label={plateLabel} trackRef={rootRef} className="size-full text-on-page" />
      </div>
    </section>
  );
}

export default BurinHatch;
