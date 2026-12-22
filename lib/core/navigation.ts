/**
 * Bottom navigation entries. Later modules (mail, calendar, routines) add
 * entries here via the module registry in step 2.
 */
export type NavIcon = "inbox" | "finance" | "savings" | "habits" | "settings";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/inbox", label: "Inbox", icon: "inbox" },
  { href: "/finance", label: "Finance", icon: "finance" },
  { href: "/savings", label: "Savings", icon: "savings" },
  { href: "/habits", label: "Habits", icon: "habits" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
