import { describe, expect, it } from "vitest";
import { NAV_ITEMS, isNavItemActive } from "@/lib/core/navigation";

describe("navigation", () => {
  it("has the four phase-1 tabs in order", () => {
    expect(NAV_ITEMS.map((i) => i.label)).toEqual(["Inbox", "Finanzen", "Sparziel", "Einstellungen"]);
  });

  it("marks exact and nested paths active", () => {
    expect(isNavItemActive("/finance", "/finance")).toBe(true);
    expect(isNavItemActive("/finance/budgets", "/finance")).toBe(true);
  });

  it("does not match prefixes of other words", () => {
    expect(isNavItemActive("/financeX", "/finance")).toBe(false);
    expect(isNavItemActive("/inbox", "/finance")).toBe(false);
  });
});
