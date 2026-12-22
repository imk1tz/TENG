import type { Metadata } from "next";
import { PiggyBank } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Savings" };

export default function SavingsPage() {
  return (
    <>
      <PageHeader title="Savings" subtitle="University" />
      <EmptyState icon={<PiggyBank />} title="Coming soon">
        Soon you&rsquo;ll see here how your university savings are going.
      </EmptyState>
    </>
  );
}
