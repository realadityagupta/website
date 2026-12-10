import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { refunds } from "@/content/legal";

export const metadata: Metadata = { title: "Refund Policy", description: refunds.description };

export default function RefundsPage() {
  return <LegalPage doc={refunds} />;
}
