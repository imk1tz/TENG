import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <>
      <PageHeader title="Inbox" subtitle="Nichts wartet auf dich." />
      <EmptyState icon={<Inbox />} title="Alles erledigt 🎉">
        Hier landet alles, was eine Entscheidung von dir braucht.
      </EmptyState>
    </>
  );
}
