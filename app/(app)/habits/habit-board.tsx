"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight, CircleCheck, Minus, Pencil, Plus, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HabitsState } from "@/lib/modules/habits/data";
import {
  MAX_GOAL,
  MIN_GOAL,
  applyEdit,
  applyTap,
  buildView,
  type HabitItem,
  type SlotEdit,
  type SlotIndex,
} from "@/lib/modules/habits/logic";
import { cn } from "@/lib/utils";
import { editAction, tapAction, undoAction, type ActionResult } from "./actions";

type Change = { type: "tap"; slot: SlotIndex } | { type: "edit"; slot: SlotIndex; edit: SlotEdit };

function reduce(state: HabitsState, change: Change): HabitsState {
  if (change.type === "edit") return { ...state, slots: applyEdit(state.slots, change.slot, change.edit) };
  const slot = state.slots.find((s) => s.slot === change.slot);
  if (!slot) return state;
  return { ...state, log: applyTap(state.log, slot.name, state.today), canUndo: true };
}

export function HabitBoard({ state }: { state: HabitsState }) {
  const [shown, show] = useOptimistic(state, reduce);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const view = buildView(shown.slots, shown.log, shown.today);

  function run(change: Change | null, action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      if (change) show(change);
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  const tap = (slot: SlotIndex) => run({ type: "tap", slot }, () => tapAction(slot));
  const edit = (slot: SlotIndex, change: SlotEdit) =>
    run({ type: "edit", slot, edit: change }, () => editAction(slot, change));
  const undo = () => run(null, () => undoAction());

  return (
    <div className="flex flex-col gap-3 pb-4">
      <header className="flex items-start justify-between gap-3 pb-3 pt-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">Habits</h1>
          <p className="text-muted-foreground" aria-live="polite">
            {editing ? "Pick your 3 habits and goals" : `${view.doneCount} of 3 goals done`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {!editing && shown.canUndo && (
            <Button variant="ghost" size="icon-lg" className="size-11" onClick={undo} disabled={pending} aria-label="Undo last tap">
              <Undo2 className="size-5" />
            </Button>
          )}
          {editing ? (
            <Button size="lg" className="h-11" onClick={() => setEditing(false)}>
              <Check className="size-5" /> Done
            </Button>
          ) : (
            <Button variant="ghost" size="icon-lg" className="size-11" onClick={() => setEditing(true)} aria-label="Edit habits">
              <Pencil className="size-5" />
            </Button>
          )}
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {view.items.map((item) =>
        editing ? (
          <HabitEditor key={item.slot} item={item} onEdit={(change) => edit(item.slot, change)} />
        ) : (
          <HabitCard key={item.slot} item={item} onTap={() => tap(item.slot)} />
        ),
      )}

      {!editing && <History items={view.items} />}
    </div>
  );
}

function ProgressBar({ share }: { share: number }) {
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-foreground/10 ring-1 ring-habit shadow-[0_0_0_3px] shadow-habit/15">
      <div className="h-full rounded-full bg-habit transition-[width] duration-300" style={{ width: `${share * 100}%` }} />
    </div>
  );
}

function HabitCard({ item, onTap }: { item: HabitItem; onTap: () => void }) {
  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={`${item.name}: ${item.count} of ${item.goal} ${item.periodLabel}${item.done ? ", goal done" : ""}. Tap to add 1.`}
      className="flex w-full flex-col gap-3 rounded-2xl border bg-card p-4 text-left transition-transform active:scale-[0.98]"
    >
      <div className="flex w-full items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1.5 text-lg font-semibold">
            {item.name}
            {item.done && <CircleCheck className="size-5 fill-habit text-card" aria-hidden />}
          </span>
          <span className="text-sm text-muted-foreground">{item.periodLabel}</span>
        </div>
        <span className="text-3xl font-bold tabular-nums">{item.tally}</span>
      </div>
      <ProgressBar share={item.share} />
    </button>
  );
}

function HabitEditor({ item, onEdit }: { item: HabitItem; onEdit: (change: SlotEdit) => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <span className="text-sm text-muted-foreground">Habit {item.slot + 1} of 3</span>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-lg" className="size-11" onClick={() => onEdit({ kind: "name", dir: -1 })} aria-label={`Habit ${item.slot + 1}: previous in list`}>
          <ChevronLeft className="size-5" />
        </Button>
        <button
          type="button"
          onClick={() => onEdit({ kind: "name", dir: 1 })}
          className="h-11 flex-1 rounded-xl text-lg font-semibold ring-1 ring-habit"
          aria-label={`Habit ${item.slot + 1}: ${item.name}. Tap for the next habit in the list.`}
        >
          {item.name}
        </button>
        <Button variant="ghost" size="icon-lg" className="size-11" onClick={() => onEdit({ kind: "name", dir: 1 })} aria-label={`Habit ${item.slot + 1}: next in list`}>
          <ChevronRight className="size-5" />
        </Button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-lg" className="size-11" disabled={item.goal <= MIN_GOAL} onClick={() => onEdit({ kind: "goal", delta: -1 })} aria-label={`1 less for ${item.name}`}>
            <Minus className="size-5" />
          </Button>
          <span className="w-12 text-center text-xl font-bold tabular-nums">{item.goal}×</span>
          <Button variant="outline" size="icon-lg" className="size-11" disabled={item.goal >= MAX_GOAL} onClick={() => onEdit({ kind: "goal", delta: 1 })} aria-label={`1 more for ${item.name}`}>
            <Plus className="size-5" />
          </Button>
        </div>
        <div role="radiogroup" aria-label={`Period for ${item.name}`} className="flex rounded-xl bg-muted p-1">
          {(["day", "week"] as const).map((period) => (
            <button
              key={period}
              type="button"
              role="radio"
              aria-checked={item.period === period}
              onClick={() => item.period !== period && onEdit({ kind: "period" })}
              className={cn(
                "h-9 rounded-lg px-3 text-sm font-medium",
                item.period === period ? "bg-card shadow-sm" : "text-muted-foreground",
              )}
            >
              {period === "day" ? "Daily" : "Weekly"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function History({ items }: { items: HabitItem[] }) {
  return (
    <section aria-labelledby="history-title" className="mt-3 flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <h2 id="history-title" className="font-semibold">Last 4 weeks</h2>
      <div className="grid grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.slot} className="flex flex-col gap-2">
            <span className="truncate text-sm text-muted-foreground">{item.name}</span>
            <div className="grid grid-cols-7 gap-1" role="img" aria-label={`${item.name}: ${item.history.filter((v) => v > 0).length} of the last 28 days with taps`}>
              {item.history.map((value, i) => (
                <span
                  key={i}
                  className={cn(
                    "aspect-square rounded-full",
                    value > 0 ? "bg-habit" : "bg-foreground/10",
                    i === item.history.length - 1 && "ring-1 ring-foreground/60 ring-offset-1 ring-offset-card",
                  )}
                  style={value > 0 ? { opacity: 0.25 + 0.75 * value } : undefined}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
