/**
 * Habits module: pure logic, ported from the "Três hábitos" widget.
 * Exactly three habits; tap adds 1 (max 99 a day); each habit has a goal
 * (1–20) per day or per week (Monday through today).
 */

export const HABIT_NAMES = ["Creatine", "Read", "Exercise", "Water", "Eat", "Meditate"] as const;
export type HabitName = (typeof HABIT_NAMES)[number];
export type HabitPeriod = "day" | "week";
export type SlotIndex = 0 | 1 | 2;

export const SLOT_COUNT = 3;
export const MIN_GOAL = 1;
export const MAX_GOAL = 20;
export const MAX_COUNT = 99;
export const HISTORY_DAYS = 28;
export const TIME_ZONE = "Europe/Berlin";

export interface HabitSlot {
  slot: SlotIndex;
  name: HabitName;
  goal: number;
  period: HabitPeriod;
}

export const DEFAULT_SLOTS: readonly HabitSlot[] = [
  { slot: 0, name: "Creatine", goal: 1, period: "day" },
  { slot: 1, name: "Exercise", goal: 3, period: "week" },
  { slot: 2, name: "Water", goal: 8, period: "day" },
];

/** Taps per day number and habit name: { [day]: { [name]: count } }. */
export type HabitLog = Record<number, Partial<Record<HabitName, number>>>;

const MS_PER_DAY = 86_400_000;

/** Whole days since 1970-01-01 for a calendar date. */
export function dayAt(year: number, month: number, day: number): number {
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

const dayFormat = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, year: "numeric", month: "numeric", day: "numeric" });

/** The calendar day (in Berlin) that an instant falls on. */
export function dayOf(instant: Date): number {
  const parts: Record<string, number> = {};
  for (const { type, value } of dayFormat.formatToParts(instant)) parts[type] = Number(value);
  return dayAt(parts.year, parts.month, parts.day);
}

/** "2026-12-22" → day number. */
export function dayFromIsoDate(iso: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) throw new Error(`Invalid date: ${iso}`);
  return dayAt(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** Day number → "2026-12-22". */
export function isoDateFromDay(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Monday of the week that contains `day`. */
export function mondayOf(day: number): number {
  const weekday = new Date(day * MS_PER_DAY).getUTCDay(); // 0 = Sunday
  return day - ((weekday + 6) % 7);
}

export function countOn(log: HabitLog, name: HabitName, day: number): number {
  return log[day]?.[name] ?? 0;
}

/** Count for the habit's current period: today, or Monday through today. */
export function periodCount(log: HabitLog, slot: HabitSlot, today: number): number {
  if (slot.period === "day") return countOn(log, slot.name, today);
  let sum = 0;
  for (let day = mondayOf(today); day <= today; day++) sum += countOn(log, slot.name, day);
  return sum;
}

export interface HabitItem extends HabitSlot {
  count: number;
  done: boolean;
  /** Progress towards the goal, 0–1. */
  share: number;
  tally: string;
  periodLabel: string;
  /** Last HISTORY_DAYS days, oldest first, each 0–1. */
  history: number[];
}

export interface HabitView {
  items: HabitItem[];
  doneCount: number;
}

export function buildView(slots: readonly HabitSlot[], log: HabitLog, today: number): HabitView {
  const items = [...slots]
    .sort((a, b) => a.slot - b.slot)
    .map((slot): HabitItem => {
      const count = periodCount(log, slot, today);
      const history: number[] = [];
      for (let day = today - HISTORY_DAYS + 1; day <= today; day++) {
        const taps = countOn(log, slot.name, day);
        // Daily habit: strength = count/goal. Weekly habit: filled if done that day at all.
        history.push(slot.period === "day" ? Math.min(1, taps / slot.goal) : taps > 0 ? 1 : 0);
      }
      return {
        ...slot,
        count,
        done: count >= slot.goal,
        share: Math.min(1, count / slot.goal),
        tally: `${count}/${slot.goal}`,
        periodLabel: slot.period === "day" ? "today" : "this week",
        history,
      };
    });
  return { items, doneCount: items.filter((item) => item.done).length };
}

/** Log after one tap on a habit today (used for instant feedback before the server confirms). */
export function applyTap(log: HabitLog, name: HabitName, today: number): HabitLog {
  const day = { ...log[today] };
  day[name] = Math.min(MAX_COUNT, (day[name] ?? 0) + 1);
  return { ...log, [today]: day };
}

/**
 * Next name in the list for a slot, in direction `dir` (+1 or -1),
 * skipping names the other two slots use, so there are never duplicates.
 */
export function cycleName(slots: readonly HabitSlot[], slotIndex: SlotIndex, dir: 1 | -1): HabitName {
  const current = slots.find((s) => s.slot === slotIndex);
  if (!current) throw new Error(`Unknown slot ${slotIndex}`);
  const used = new Set(slots.filter((s) => s.slot !== slotIndex).map((s) => s.name));
  let k = Math.max(0, HABIT_NAMES.indexOf(current.name));
  do {
    k = (k + dir + HABIT_NAMES.length) % HABIT_NAMES.length;
  } while (used.has(HABIT_NAMES[k]));
  return HABIT_NAMES[k];
}

export function stepGoal(goal: number, delta: 1 | -1): number {
  return Math.max(MIN_GOAL, Math.min(MAX_GOAL, goal + delta));
}

export function togglePeriod(period: HabitPeriod): HabitPeriod {
  return period === "day" ? "week" : "day";
}

export function isHabitName(value: string): value is HabitName {
  return (HABIT_NAMES as readonly string[]).includes(value);
}

export type SlotEdit = { kind: "name"; dir: 1 | -1 } | { kind: "goal"; delta: 1 | -1 } | { kind: "period" };

/** The three slots after one edit to `slotIndex`. */
export function applyEdit(slots: readonly HabitSlot[], slotIndex: SlotIndex, edit: SlotEdit): HabitSlot[] {
  return slots.map((s) => {
    if (s.slot !== slotIndex) return s;
    if (edit.kind === "name") return { ...s, name: cycleName(slots, slotIndex, edit.dir) };
    if (edit.kind === "goal") return { ...s, goal: stepGoal(s.goal, edit.delta) };
    return { ...s, period: togglePeriod(s.period) };
  });
}
