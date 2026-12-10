import { SiteHeader } from "@/components/landing/hero";
import { LegalSwitcher } from "@/components/site/legal-switcher";

/**
 * Shared by Terms, Privacy and Refunds. Because the layout persists while you
 * move between them, the switcher's indicator slides instead of jumping.
 */
export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <SiteHeader />
      <LegalSwitcher />
      {children}
    </div>
  );
}
