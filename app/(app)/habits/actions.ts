"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { editHabitSlot, tapHabit, undoLastTap } from "@/lib/modules/habits/data";
import type { SlotEdit, SlotIndex } from "@/lib/modules/habits/logic";

export type ActionResult = { ok: true } | { ok: false; error: string };

const slotSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const editSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("name"), dir: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ kind: z.literal("goal"), delta: z.union([z.literal(1), z.literal(-1)]) }),
  z.object({ kind: z.literal("period") }),
]);

const FAILED = "Couldn't save that. Check your connection and try again.";

async function run(work: () => Promise<void>, label: string): Promise<ActionResult> {
  try {
    await work();
    refresh();
    return { ok: true };
  } catch (error) {
    // Error codes only: logs never contain personal data.
    console.error(`habits.${label} failed`, error instanceof Error ? error.message : "unknown");
    return { ok: false, error: FAILED };
  }
}

export async function tapAction(slot: SlotIndex): Promise<ActionResult> {
  const parsed = slotSchema.safeParse(slot);
  if (!parsed.success) return { ok: false, error: FAILED };
  return run(() => tapHabit(parsed.data), "tap");
}

export async function undoAction(): Promise<ActionResult> {
  return run(() => undoLastTap(), "undo");
}

export async function editAction(slot: SlotIndex, edit: SlotEdit): Promise<ActionResult> {
  const parsedSlot = slotSchema.safeParse(slot);
  const parsedEdit = editSchema.safeParse(edit);
  if (!parsedSlot.success || !parsedEdit.success) return { ok: false, error: FAILED };
  return run(() => editHabitSlot(parsedSlot.data, parsedEdit.data), "edit");
}
