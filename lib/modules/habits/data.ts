import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_SLOTS,
  HISTORY_DAYS,
  applyEdit,
  dayFromIsoDate,
  dayOf,
  isHabitName,
  isoDateFromDay,
  type HabitLog,
  type HabitPeriod,
  type HabitSlot,
  type SlotEdit,
  type SlotIndex,
} from "./logic";

export interface HabitsState {
  slots: HabitSlot[];
  log: HabitLog;
  today: number;
  canUndo: boolean;
}

function toSlot(row: { slot: number; name: string; goal: number; period: string }): HabitSlot | null {
  if (row.slot < 0 || row.slot > 2 || !isHabitName(row.name)) return null;
  if (row.period !== "day" && row.period !== "week") return null;
  return { slot: row.slot as SlotIndex, name: row.name, goal: row.goal, period: row.period as HabitPeriod };
}

async function loadSlots(supabase: Awaited<ReturnType<typeof createClient>>): Promise<HabitSlot[]> {
  const { data, error } = await supabase.from("habit_slots").select("slot, name, goal, period").order("slot");
  if (error) throw new Error(`habit_slots: ${error.code}`);
  return data.map(toSlot).filter((s): s is HabitSlot => s !== null);
}

/** Loads the signed-in user's habits; creates the three default habits on first use. */
export async function getHabitsState(): Promise<HabitsState> {
  const supabase = await createClient();
  const today = dayOf(new Date());

  let slots = await loadSlots(supabase);
  if (slots.length < 3) {
    const { error } = await supabase
      .from("habit_slots")
      .upsert(DEFAULT_SLOTS.map(({ slot, name, goal, period }) => ({ slot, name, goal, period })), {
        onConflict: "user_id,slot",
        ignoreDuplicates: true,
      });
    if (error) throw new Error(`habit_slots seed: ${error.code}`);
    slots = await loadSlots(supabase);
  }

  const [counts, undo] = await Promise.all([
    supabase
      .from("habit_counts")
      .select("day, name, count")
      .gte("day", isoDateFromDay(today - HISTORY_DAYS + 1)),
    supabase.from("habit_undo").select("id").limit(1),
  ]);
  if (counts.error) throw new Error(`habit_counts: ${counts.error.code}`);
  if (undo.error) throw new Error(`habit_undo: ${undo.error.code}`);

  const log: HabitLog = {};
  for (const row of counts.data) {
    if (!isHabitName(row.name)) continue;
    const day = dayFromIsoDate(row.day);
    (log[day] ??= {})[row.name] = row.count;
  }

  return { slots, log, today, canUndo: undo.data.length > 0 };
}

export async function tapHabit(slot: SlotIndex): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("habit_tap", { p_slot: slot });
  if (error) throw new Error(`habit_tap: ${error.code}`);
}

export async function undoLastTap(): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("habit_undo_last");
  if (error) throw new Error(`habit_undo_last: ${error.code}`);
}

/** Applies one edit to a slot, computed from the current saved slots. */
export async function editHabitSlot(slot: SlotIndex, edit: SlotEdit): Promise<void> {
  const supabase = await createClient();
  const slots = await loadSlots(supabase);
  const next = applyEdit(slots, slot, edit).find((s) => s.slot === slot);
  if (!next) throw new Error("habit slot not found");

  const { error } = await supabase
    .from("habit_slots")
    .update({ name: next.name, goal: next.goal, period: next.period, updated_at: new Date().toISOString() })
    .eq("slot", slot);
  if (error) throw new Error(`habit_slots update: ${error.code}`);
}
