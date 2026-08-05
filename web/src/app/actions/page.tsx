"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Wrench } from "lucide-react";
import { useApp } from "@/components/app-providers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PriorityBadge,
  ResultCount,
  SearchInput,
  Spinner,
  StatusBadge,
  inputClass,
} from "@/components/ui";
import { NewActionSheet } from "@/components/new-action-sheet";
import { db } from "@/lib/offline/db";
import { ACTION_PRIORITIES, ACTION_PRIORITY_LABEL } from "@/lib/types";
import { cn, dueLabel, matchesQuery } from "@/lib/utils";

interface MirrorAction {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  siteName: string;
  assigneeId: string | null;
  assigneeName: string;
  createdByName: string;
  /** The checklist line this action came from — searchable, people remember it. */
  questionText: string;
  dueDate: string | null;
  createdAt: string;
  inspectionId: string | null;
}

type Scope = "mine" | "all" | "overdue";

export default function ActionsPage() {
  const { user } = useApp();
  const [scope, setScope] = useState<Scope>("mine");
  const [status, setStatus] = useState("open");
  const [query, setQuery] = useState("");
  const [site, setSite] = useState("");
  const [priority, setPriority] = useState("");
  const [composing, setComposing] = useState(false);

  const actions = useLiveQuery(async () => {
    const row = await db().mirror.get("actions");
    return (row?.value ?? []) as MirrorAction[];
  }, []);

  /** Everything matching scope + status, before the search box narrows it. */
  const inScope = useMemo(() => {
    const list = actions ?? [];
    return list
      .filter((a) => {
        if (scope === "mine" && a.assigneeId !== user?.id) return false;
        if (scope === "overdue") {
          if (!a.dueDate) return false;
          if (a.status === "VERIFIED") return false;
          if (new Date(a.dueDate) >= new Date()) return false;
        }
        if (status === "open" && !["OPEN", "IN_PROGRESS"].includes(a.status))
          return false;
        if (status === "awaiting" && a.status !== "COMPLETED") return false;
        if (status === "closed" && a.status !== "VERIFIED") return false;
        return true;
      })
      .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
  }, [actions, scope, status, user?.id]);

  const filtered = useMemo(
    () =>
      inScope.filter((a) => {
        if (site && a.siteName !== site) return false;
        if (priority && a.priority !== priority) return false;
        // Searching the source question matters: people remember the checklist
        // line that failed, not the wording of the generated action title.
        return matchesQuery(
          query,
          a.title,
          a.description,
          a.siteName,
          a.assigneeName,
          a.createdByName,
          a.questionText,
        );
      }),
    [inScope, query, site, priority],
  );

  const siteNames = useMemo(
    () =>
      Array.from(new Set((actions ?? []).map((a) => a.siteName).filter(Boolean))).sort(),
    [actions],
  );

  const counts = useMemo(() => {
    const list = actions ?? [];
    const now = new Date();
    return {
      mine: list.filter(
        (a) => a.assigneeId === user?.id && ["OPEN", "IN_PROGRESS"].includes(a.status),
      ).length,
      all: list.filter((a) => ["OPEN", "IN_PROGRESS"].includes(a.status)).length,
      overdue: list.filter(
        (a) =>
          a.dueDate && a.status !== "VERIFIED" && new Date(a.dueDate) < now,
      ).length,
    };
  }, [actions, user?.id]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Acțiuni corective</h1>
          <p className="muted text-sm">
            {counts.all} deschise la nivelul organizației · {counts.overdue} cu
            termen depășit
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setComposing(true)}>
          <Plus size={16} /> Adaugă acțiune
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["mine", `Alocate mie (${counts.mine})`],
            ["all", `Toți (${counts.all})`],
            ["overdue", `Termen depășit (${counts.overdue})`],
          ] as [Scope, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setScope(key)}
            className={cn(
              "min-h-[40px] rounded-full px-3.5 text-sm font-medium",
              scope === key
                ? "bg-brand-700 text-white"
                : "border border-[var(--border)] hover:bg-[var(--surface-2)]",
            )}
          >
            {label}
          </button>
        ))}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filtrează după stare"
          className={`${inputClass} ml-auto max-w-[210px]`}
        >
          <option value="open">Deschise și în lucru</option>
          <option value="awaiting">În așteptarea verificării</option>
          <option value="closed">Închise</option>
          <option value="any">Orice stare</option>
        </select>
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Caută după titlu, punct din checklist, responsabil…"
          label="Caută acțiuni"
        />
        <select
          value={site}
          onChange={(e) => setSite(e.target.value)}
          aria-label="Filtrează după locație"
          className={inputClass}
        >
          <option value="">Toate locațiile</option>
          {siteNames.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Filtrează după prioritate"
          className={inputClass}
        >
          <option value="">Orice prioritate</option>
          {ACTION_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {ACTION_PRIORITY_LABEL[p]}
            </option>
          ))}
        </select>
      </div>

      {inScope.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <ResultCount
            shown={filtered.length}
            total={inScope.length}
            noun="acțiune"
            nounPlural="acțiuni"
          />
          {(query || site || priority) && (
            <button
              onClick={() => {
                setQuery("");
                setSite("");
                setPriority("");
              }}
              className="text-sm font-medium text-brand-700 dark:text-brand-300"
            >
              Renunță la filtre
            </button>
          )}
        </div>
      )}

      {actions === undefined ? (
        <Card className="flex items-center gap-2 p-5 text-sm">
          <Spinner /> Se încarcă…
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench size={26} />}
          title={
            inScope.length > 0 ? "Niciun rezultat" : "Nimic aici"
          }
          body={
            inScope.length > 0
              ? `Nicio acțiune nu corespunde căutării${query ? ` „${query}”` : ""}. Încearcă alți termeni sau renunță la filtre.`
              : scope === "mine"
                ? "Nu ai nicio acțiune alocată în această stare."
                : "Nicio acțiune nu corespunde acestor filtre."
          }
        />
      ) : (
        <ul className="space-y-2">
          {filtered.map((a) => {
            const due = dueLabel(a.dueDate);
            return (
              <li key={a.id}>
                <Link href={`/actions/${a.id}`}>
                  <Card
                    className={cn(
                      "p-4 hover:bg-[var(--surface-2)]",
                      due.tone === "overdue" &&
                        a.status !== "VERIFIED" &&
                        "border-l-4 border-l-rose-500",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium leading-snug">{a.title}</p>
                        <p className="muted mt-1 text-sm">
                          {a.siteName || "Fără locație"} ·{" "}
                          {a.assigneeName || "Fără responsabil"}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <PriorityBadge priority={a.priority} />
                          <StatusBadge status={a.status} />
                          {a.inspectionId && (
                            <Badge tone="slate">Din inspecție</Badge>
                          )}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 text-xs font-semibold",
                          due.tone === "overdue" && "text-rose-600",
                          due.tone === "today" && "text-amber-600",
                          (due.tone === "later" || due.tone === "none") && "muted",
                        )}
                      >
                        {due.text}
                      </span>
                    </div>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {composing && <NewActionSheet onClose={() => setComposing(false)} />}
    </div>
  );
}
