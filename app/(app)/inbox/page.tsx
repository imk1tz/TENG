import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" subtitle="Nothing is waiting for you." />
      <EmptyState icon={<Inbox />} title="All done">
        Everything that needs a decision from you lands here.
      </EmptyState>
    </>
  );
}
