import type { Metadata } from "next";
import { Suspense } from "react";
import { getHabitsState } from "@/lib/modules/habits/data";
import { HabitBoard } from "./habit-board";

export const metadata: Metadata = { title: "Habits" };

export default function HabitsPage() {
  return (
    <Suspense fallback={<HabitsSkeleton />}>
      <Habits />
    </Suspense>
  );
}

async function Habits() {
  const state = await getHabitsState();
  return <HabitBoard state={state} />;
}

function HabitsSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3 pt-4">
      <h1 className="pb-6 text-3xl font-bold tracking-tight">Habits</h1>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[104px] animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
