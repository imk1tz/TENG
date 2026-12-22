import { describe, expect, it } from "vitest";
import {
  DEFAULT_SLOTS,
  HISTORY_DAYS,
  applyEdit,
  applyTap,
  buildView,
  cycleName,
  dayAt,
  dayFromIsoDate,
  dayOf,
  isoDateFromDay,
  mondayOf,
  periodCount,
  stepGoal,
  togglePeriod,
  type HabitLog,
  type HabitSlot,
} from "@/lib/modules/habits/logic";

// Tuesday, 22 December 2026
const TUE = dayAt(2026, 12, 22);
const MON = dayAt(2026, 12, 21);
const SUN_BEFORE = dayAt(2026, 12, 20);

describe("days", () => {
  it("counts whole days since 1970", () => {
    expect(dayAt(1970, 1, 1)).toBe(0);
    expect(dayAt(2026, 12, 22)).toBe(20809);
  });

  it("uses the Berlin calendar day, not UTC", () => {
    // 23:30 UTC on 21 Dec is already 00:30 on 22 Dec in Berlin (winter, UTC+1)
    expect(dayOf(new Date("2026-12-21T23:30:00Z"))).toBe(TUE);
    // 21:30 UTC in summer is 23:30 in Berlin (UTC+2), still the same day
    expect(dayOf(new Date("2026-07-01T21:30:00Z"))).toBe(dayAt(2026, 7, 1));
    expect(dayOf(new Date("2026-07-01T22:30:00Z"))).toBe(dayAt(2026, 7, 2));
  });

  it("converts ISO dates both ways", () => {
    expect(dayFromIsoDate("2026-12-22")).toBe(TUE);
    expect(isoDateFromDay(TUE)).toBe("2026-12-22");
    expect(() => dayFromIsoDate("22.12.2026")).toThrow();
  });

  it("finds Monday as the start of the week", () => {
    expect(mondayOf(TUE)).toBe(MON);
    expect(mondayOf(MON)).toBe(MON);
    expect(mondayOf(SUN_BEFORE)).toBe(dayAt(2026, 12, 14));
  });
});

describe("counting", () => {
  const log: HabitLog = {
    [SUN_BEFORE]: { Exercise: 2, Water: 5 },
    [MON]: { Exercise: 1, Water: 8 },
    [TUE]: { Exercise: 1, Water: 3, Creatine: 1 },
  };
  const [creatine, exercise, water] = DEFAULT_SLOTS;

  it("daily habits count today only", () => {
    expect(periodCount(log, water, TUE)).toBe(3);
    expect(periodCount(log, creatine, TUE)).toBe(1);
  });

  it("weekly habits sum Monday through today, ignoring last week", () => {
    expect(periodCount(log, exercise, TUE)).toBe(2);
    expect(periodCount(log, exercise, SUN_BEFORE)).toBe(2);
  });

  it("builds the view with done flags, tallies and labels", () => {
    const view = buildView(DEFAULT_SLOTS, log, TUE);
    expect(view.items.map((i) => [i.name, i.tally, i.done, i.periodLabel])).toEqual([
      ["Creatine", "1/1", true, "today"],
      ["Exercise", "2/3", false, "this week"],
      ["Water", "3/8", false, "today"],
    ]);
    expect(view.doneCount).toBe(1);
    expect(view.items[2].share).toBeCloseTo(3 / 8);
  });

  it("keeps counting past the goal but caps the bar at 100%", () => {
    const view = buildView(DEFAULT_SLOTS, { [TUE]: { Creatine: 4 } }, TUE);
    expect(view.items[0].tally).toBe("4/1");
    expect(view.items[0].share).toBe(1);
  });

  it("builds 28 days of history: strength for daily, filled-or-not for weekly", () => {
    const view = buildView(DEFAULT_SLOTS, log, TUE);
    const water = view.items[2].history;
    const exercise = view.items[1].history;
    expect(water).toHaveLength(HISTORY_DAYS);
    expect(water.slice(-3)).toEqual([5 / 8, 1, 3 / 8]);
    expect(exercise.slice(-3)).toEqual([1, 1, 1]);
    expect(exercise[0]).toBe(0);
  });

  it("sorts items by slot", () => {
    const reversed = [...DEFAULT_SLOTS].reverse();
    expect(buildView(reversed, {}, TUE).items.map((i) => i.slot)).toEqual([0, 1, 2]);
  });
});

describe("tapping", () => {
  it("adds one without changing the original log", () => {
    const log: HabitLog = { [TUE]: { Water: 2 } };
    const next = applyTap(log, "Water", TUE);
    expect(next[TUE].Water).toBe(3);
    expect(log[TUE].Water).toBe(2);
    expect(applyTap({}, "Read", TUE)[TUE].Read).toBe(1);
  });

  it("stops at 99 a day", () => {
    expect(applyTap({ [TUE]: { Water: 99 } }, "Water", TUE)[TUE].Water).toBe(99);
  });
});

describe("editing", () => {
  const slots: HabitSlot[] = [...DEFAULT_SLOTS];

  it("cycles names forward and back, skipping names used by other slots", () => {
    // List: Creatine, Read, Exercise, Water, Eat, Meditate. Others use Exercise and Water.
    expect(cycleName(slots, 0, 1)).toBe("Read");
    expect(cycleName(slots, 0, -1)).toBe("Meditate");
    // From Exercise forward: Water is used by slot 2 → Eat
    expect(cycleName(slots, 1, 1)).toBe("Eat");
    // From Water back: Exercise is used by slot 1 → Read
    expect(cycleName(slots, 2, -1)).toBe("Read");
  });

  it("never produces a duplicate over a full cycle", () => {
    let current = [...slots];
    for (let i = 0; i < 12; i++) {
      const name = cycleName(current, 1, 1);
      current = current.map((s) => (s.slot === 1 ? { ...s, name } : s));
      expect(new Set(current.map((s) => s.name)).size).toBe(3);
    }
  });

  it("keeps goals between 1 and 20", () => {
    expect(stepGoal(1, -1)).toBe(1);
    expect(stepGoal(1, 1)).toBe(2);
    expect(stepGoal(20, 1)).toBe(20);
  });

  it("toggles between day and week", () => {
    expect(togglePeriod("day")).toBe("week");
    expect(togglePeriod("week")).toBe("day");
  });

  it("applies one edit to one slot only", () => {
    expect(applyEdit(slots, 0, { kind: "name", dir: 1 }).map((s) => s.name)).toEqual(["Read", "Exercise", "Water"]);
    expect(applyEdit(slots, 1, { kind: "goal", delta: 1 })[1].goal).toBe(4);
    expect(applyEdit(slots, 2, { kind: "period" })[2].period).toBe("week");
    expect(applyEdit(slots, 2, { kind: "period" })[0]).toBe(slots[0]);
  });
});
