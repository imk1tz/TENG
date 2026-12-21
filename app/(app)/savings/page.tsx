import type { Metadata } from "next";
import { PiggyBank } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Sparziel" };

export default function SavingsPage() {
  return (
    <>
      <PageHeader title="Sparziel" subtitle="Studium" />
      <EmptyState icon={<PiggyBank />} title="Bald geht's los">
        Hier siehst du bald, wie du auf dein Studium hinsparst.
      </EmptyState>
    </>
  );
}
