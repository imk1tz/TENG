"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleCheckBig, Inbox, PiggyBank, Settings, Wallet, type LucideIcon } from "lucide-react";
import { NAV_ITEMS, isNavItemActive, type NavIcon } from "@/lib/core/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<NavIcon, LucideIcon> = {
  inbox: Inbox,
  finance: Wallet,
  savings: PiggyBank,
  habits: CircleCheckBig,
  settings: Settings,
};

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur pb-safe"
    >
      <ul className="mx-auto flex max-w-lg">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isNavItemActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
