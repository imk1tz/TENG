/**
 * Bottom navigation entries. Later modules (mail, calendar, routines) add
 * entries here via the module registry in step 2.
 */
export type NavIcon = "inbox" | "finance" | "savings" | "settings";

export interface NavItem {
  href: string;
  label: string; // German UI text
  icon: NavIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/inbox", label: "Inbox", icon: "inbox" },
  { href: "/finance", label: "Finanzen", icon: "finance" },
  { href: "/savings", label: "Sparziel", icon: "savings" },
  { href: "/settings", label: "Einstellungen", icon: "settings" },
];

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
