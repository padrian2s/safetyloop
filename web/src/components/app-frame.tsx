"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BarChart3,
  Bell,
  ClipboardCheck,
  ClipboardList,
  Home,
  LayoutTemplate,
  Wrench,
} from "lucide-react";
import { useApp } from "./app-providers";
import { SyncBanner } from "./sync-banner";
import { AccountMenu } from "./account-menu";
import { db } from "@/lib/offline/db";
import { can } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALL_NAV = [
  { href: "/", label: "Acasă", icon: Home, exact: true },
  { href: "/inspections", label: "Inspecții", icon: ClipboardList },
  { href: "/actions", label: "Acțiuni", icon: Wrench, badge: "actions" as const },
  { href: "/dashboard", label: "Panou", icon: BarChart3, gate: can.viewDashboard },
  { href: "/templates", label: "Șabloane", icon: LayoutTemplate, gate: can.manageTemplates },
];

/** Routes that render standalone — no chrome, so the report prints clean. */
function isBareRoute(pathname: string) {
  return (
    pathname.includes("/report") ||
    pathname.startsWith("/inspect/") ||
    pathname === "/login"
  );
}

/** Routes that render without an authenticated user. */
function isPublicRoute(pathname: string) {
  return pathname === "/login" || pathname === "/offline";
}

export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useApp();

  // Every hook runs before any early return — bailing out first would change the
  // hook count between renders and blow up when the session state flips.
  const openActionCount = useOpenActionCount(user?.id);
  const unreadNotifications = useUnreadNotifications();

  // A cookie survived but the session behind it did not — expired, revoked, or
  // wiped by a server restart. Middleware cannot detect this (no DB on the
  // edge), so say so plainly instead of rendering an empty shell with no exit.
  if (!user && !isPublicRoute(pathname)) {
    return (
      <main id="main" className="mx-auto max-w-sm px-4 py-24 text-center">
        <h1 className="text-lg font-semibold">Sesiunea a expirat</h1>
        <p className="muted mt-2 text-sm">
          Autentifică-te din nou pentru a continua. Inspecțiile începute rămân
          salvate pe acest dispozitiv.
        </p>
        <a
          href="/login"
          className="mt-6 inline-flex min-h-[48px] items-center rounded-xl bg-brand-700 px-5 font-medium text-white"
        >
          Mergi la autentificare
        </a>
      </main>
    );
  }

  const bare = isBareRoute(pathname) || !user;

  // Hiding a link is convenience, not access control — the pages and API routes
  // enforce the same `can.*` checks server-side.
  const NAV = ALL_NAV.filter((item) => !item.gate || (user && item.gate(user.role)));

  if (bare) {
    return (
      <>
        <SyncBanner />
        <main id="main">{children}</main>
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-7xl">
      {/* Desktop sidebar — a progressive enhancement of the mobile tab bar. */}
      <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-[var(--border)] px-3 py-4 lg:flex">
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white">
            {user?.orgLogo ?? "SL"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">SafetyLoop</span>
            <span className="muted block truncate text-xs">{user?.orgName}</span>
          </span>
        </Link>

        <nav className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "tap flex items-center gap-3 rounded-xl px-3 text-sm font-medium",
                  active
                    ? "bg-brand-700 text-white"
                    : "hover:bg-[var(--surface-2)]",
                )}
              >
                <Icon size={19} aria-hidden />
                <span className="flex-1">{item.label}</span>
                {item.badge === "actions" && openActionCount > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                      active ? "bg-white/20" : "bg-rose-500/15 text-rose-600",
                    )}
                  >
                    {openActionCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/notifications"
          aria-current={pathname.startsWith("/notifications") ? "page" : undefined}
          className={cn(
            "tap mt-1 flex items-center gap-3 rounded-xl px-3 text-sm font-medium",
            pathname.startsWith("/notifications")
              ? "bg-brand-700 text-white"
              : "hover:bg-[var(--surface-2)]",
          )}
        >
          <Bell size={19} aria-hidden />
          <span className="flex-1">Notificări</span>
          {unreadNotifications > 0 && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                pathname.startsWith("/notifications")
                  ? "bg-white/20"
                  : "bg-sky-500/15 text-sky-600",
              )}
            >
              {unreadNotifications}
            </span>
          )}
        </Link>

        <Link
          href="/inspect/new"
          className="tap mt-4 flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-3 text-sm font-semibold text-white hover:bg-brand-800"
        >
          <ClipboardCheck size={18} aria-hidden />
          Începe inspecția
        </Link>

        <div className="mt-auto pt-4">
          <AccountMenu />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <SyncBanner />

        {/* Mobile header */}
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
              {user?.orgLogo ?? "SL"}
            </span>
            <span className="text-sm font-semibold">SafetyLoop</span>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/notifications"
              aria-label={
                unreadNotifications > 0
                  ? `Notificări, ${unreadNotifications} necitite`
                  : "Notificări"
              }
              className="tap relative flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)]"
            >
              <Bell size={20} aria-hidden />
              {unreadNotifications > 0 && (
                <span className="absolute right-1.5 top-1.5 min-w-[17px] rounded-full bg-sky-500 px-1 text-[10px] font-bold leading-[17px] text-white tabular-nums">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </Link>
            <AccountMenu compact />
          </div>
        </header>

        <main
          id="main"
          className="min-w-0 flex-1 px-4 pb-28 pt-4 lg:px-8 lg:pb-12 lg:pt-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile bottom tab bar — primary actions in the thumb zone (PRD §7.2). */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: "var(--safe-bottom)" }}
        aria-label="Navigare principală"
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0,1fr))` }}>
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium",
                    active ? "text-brand-700 dark:text-brand-300" : "muted",
                  )}
                >
                  <Icon size={21} aria-hidden />
                  {item.label}
                  {item.badge === "actions" && openActionCount > 0 && (
                    <span className="absolute right-1/2 top-1.5 translate-x-3 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold leading-4 text-white tabular-nums">
                      {openActionCount > 99 ? "99+" : openActionCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Unread notifications, from the offline mirror so the bell is right offline. */
function useUnreadNotifications(): number {
  const count = useLiveQuery(async () => {
    const row = await db().mirror.get("notifications");
    const data = row?.value as { unread?: number } | undefined;
    return data?.unread ?? 0;
  }, []);
  return count ?? 0;
}

/** Open actions assigned to me, read from the offline mirror so the badge
 *  is still correct with no connection. */
function useOpenActionCount(userId?: string): number {
  const count = useLiveQuery(async () => {
    if (!userId) return 0;
    const row = await db().mirror.get("actions");
    const actions = (row?.value ?? []) as {
      assigneeId: string | null;
      status: string;
    }[];
    return actions.filter(
      (a) =>
        a.assigneeId === userId && (a.status === "OPEN" || a.status === "IN_PROGRESS"),
    ).length;
  }, [userId]);
  return count ?? 0;
}
