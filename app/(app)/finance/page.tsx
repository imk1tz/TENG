import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Finanzen" };

export default function FinancePage() {
  return (
    <>
      <PageHeader title="Finanzen" />
      <EmptyState icon={<Wallet />} title="Noch keine Buchungen">
        Sobald der Kurzbefehl eingerichtet ist, erscheinen deine Ausgaben hier.
      </EmptyState>
    </>
  );
}
