"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BellRing,
  CheckCheck,
  ClipboardCheck,
  MessageSquare,
  OctagonAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ResultCount,
  SearchInput,
  Spinner,
} from "@/components/ui";
import { db, saveMirror } from "@/lib/offline/db";
import { cn, matchesQuery, relativeTime } from "@/lib/utils";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  severity: string;
  actionId: string | null;
  inspectionId: string | null;
  questionText: string;
  siteName: string;
  readAt: string | null;
  createdAt: string;
  channels: string;
}

const ICON: Record<string, React.ElementType> = {
  ACTION_ASSIGNED: Wrench,
  ACTION_REASSIGNED: Wrench,
  ACTION_REJECTED: OctagonAlert,
  ACTION_VERIFIED: ShieldCheck,
  ACTION_COMMENT: MessageSquare,
  ACTION_DUE_SOON: ClipboardCheck,
  ACTION_OVERDUE: OctagonAlert,
};

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [query, setQuery] = useState("");

  // Read from the offline mirror so the list still renders with no connection.
  const mirror = useLiveQuery(async () => {
    const row = await db().mirror.get("notifications");
    return (row?.value ?? null) as { unread: number; items: NotificationRow[] } | null;
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=100", { cache: "no-store" });
      if (!res.ok) throw new Error("Notificările nu au putut fi încărcate");
      await saveMirror("notifications", await res.json());
      setError(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Notificările nu au putut fi încărcate",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function markRead(ids: string[] | "all") {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ids === "all" ? { all: true } : { ids }),
    });
    await refresh();
  }

  const items = mirror?.items ?? [];
  const inScope = filter === "unread" ? items.filter((n) => !n.readAt) : items;
  const shown = inScope.filter((n) =>
    matchesQuery(query, n.title, n.body, n.questionText, n.siteName),
  );
  const unread = mirror?.unread ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notificări</h1>
          <p className="muted text-sm">
            {unread > 0
              ? `${unread} necitite`
              : "Ești la zi — nimic necitit."}
          </p>
        </div>
        {unread > 0 && (
          <Button size="sm" onClick={() => markRead("all")}>
            <CheckCheck size={15} /> Marchează tot ca citit
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        {(
          [
            ["all", `Toate (${items.length})`],
            ["unread", `Necitite (${unread})`],
          ] as ["all" | "unread", string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cn(
              "min-h-[40px] rounded-full px-3.5 text-sm font-medium",
              filter === key
                ? "bg-brand-700 text-white"
                : "border border-[var(--border)] hover:bg-[var(--surface-2)]",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Caută după punct din checklist, locație…"
        label="Caută notificări"
      />

      {inScope.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <ResultCount
            shown={shown.length}
            total={inScope.length}
            noun="notificare"
            nounPlural="notificări"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="text-sm font-medium text-brand-700 dark:text-brand-300"
            >
              Renunță la căutare
            </button>
          )}
        </div>
      )}

      {error && <p className="text-sm text-rose-600">{error}</p>}

      {loading && !mirror ? (
        <Card className="flex items-center gap-2 p-5 text-sm">
          <Spinner /> Se încarcă…
        </Card>
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<BellRing size={26} />}
          title={
            query
              ? "Niciun rezultat"
              : filter === "unread"
                ? "Nicio notificare necitită"
                : "Nicio notificare"
          }
          body={
            query
              ? `Nicio notificare nu corespunde căutării „${query}”.`
              : "Când un punct de care ești responsabil pică la audit, primești aici o notificare."
          }
        />
      ) : (
        <ul className="space-y-2">
          {shown.map((n) => {
            const Icon = ICON[n.type] ?? BellRing;
            const unreadRow = !n.readAt;
            const href = n.actionId
              ? `/actions/${n.actionId}`
              : n.inspectionId
                ? `/inspections/${n.inspectionId}`
                : "/actions";
            return (
              <li key={n.id}>
                <Link href={href} onClick={() => unreadRow && markRead([n.id])}>
                  <Card
                    className={cn(
                      "flex gap-3 p-4 hover:bg-[var(--surface-2)]",
                      unreadRow && "border-l-4",
                      unreadRow && n.severity === "critical" && "border-l-rose-500",
                      unreadRow && n.severity === "warning" && "border-l-amber-500",
                      unreadRow && n.severity === "info" && "border-l-sky-500",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                        n.severity === "critical"
                          ? "bg-rose-500/14 text-rose-600"
                          : n.severity === "warning"
                            ? "bg-amber-500/16 text-amber-600"
                            : "bg-sky-500/14 text-sky-600",
                      )}
                      aria-hidden
                    >
                      <Icon size={18} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "text-sm",
                            unreadRow ? "font-semibold" : "font-medium",
                          )}
                        >
                          {n.title}
                        </span>
                        {unreadRow && <Badge tone="blue">Nou</Badge>}
                      </span>
                      {n.body && (
                        <span className="muted mt-1 block text-sm">{n.body}</span>
                      )}
                      <span className="muted mt-1.5 block text-xs">
                        {relativeTime(n.createdAt)}
                        {n.siteName ? ` · ${n.siteName}` : ""}
                        {n.channels && !n.channels.includes("email")
                          ? " · doar în aplicație"
                          : ""}
                      </span>
                    </span>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
