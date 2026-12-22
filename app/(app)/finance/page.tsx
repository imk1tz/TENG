import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Finance" };

export default function FinancePage() {
  return (
    <>
      <PageHeader title="Finance" />
      <EmptyState icon={<Wallet />} title="No transactions yet">
        Once the Shortcut is set up, your spending shows up here.
      </EmptyState>
    </>
  );
}
