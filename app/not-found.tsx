import { Brand } from "@/components/ui/brand";
import { ButtonLink } from "@/components/ui/button";
import { Accent, Eyebrow } from "@/components/ui/section";

export default function NotFound() {
  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <header className="frame flex h-20 items-center text-on-page-top">
        <Brand className="text-lead" />
      </header>
      <main className="frame flex flex-1 flex-col items-center justify-center py-20 text-center">
        <Eyebrow icon="search" className="justify-center text-on-page-muted">Error 404</Eyebrow>
        <h1 className="mt-5 text-display text-on-page">
          Page <Accent>Not Found</Accent>
        </h1>
        <p className="mt-5 max-w-md text-lead text-on-page-muted">
          This page doesn&apos;t exist, or you don&apos;t have access to it.
        </p>
        <ButtonLink href="/" className="mt-9">
          Back to Home
        </ButtonLink>
      </main>
    </div>
  );
}
