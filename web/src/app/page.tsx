"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowRight,
  ClipboardCheck,
  ClipboardList,
  CloudOff,
  FileText,
  Plus,
  Wrench,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PriorityBadge,
  ScorePill,
  SectionHeading,
  Spinner,
} from "@/components/ui";
import { db } from "@/lib/offline/db";
import { dueLabel, relativeTime } from "@/lib/utils";
import type { InspectionDraft } from "@/lib/types";

interface MirrorAction {
  id: string;
  title: string;
  priority: string;
  status: string;
  siteName: string;
  assigneeId: string | null;
  dueDate: string | null;
}

interface MirrorInspection {
  id: string;
  templateTitle: string;
  siteName: string;
  inspectorName: string;
  submittedAt: string;
  scorePercent: number | null;
  passed: boolean | null;
  failedCount: number;
}

export default function HomePage() {
  const { user, ready } = useApp();

  const drafts = useLiveQuery(async () => {
    const all = await db().drafts.toArray();
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, []);

  const myActions = useLiveQuery(async () => {
    const row = await db().mirror.get("actions");
    const actions = (row?.value ?? []) as MirrorAction[];
    return actions
      .filter(
        (a) =>
          a.assigneeId === user?.id &&
          (a.status === "OPEN" || a.status === "IN_PROGRESS"),
      )
      .sort((a, b) => (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"))
      .slice(0, 4);
  }, [user?.id]);

  const recent = useLiveQuery(async () => {
    const row = await db().mirror.get("inspections");
    return ((row?.value ?? []) as MirrorInspection[]).slice(0, 5);
  }, []);

  const activeDrafts = (drafts ?? []).filter((d) => d.syncState === "draft");
  const unsynced = (drafts ?? []).filter((d) => d.syncState !== "draft");

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {greeting()}
          {user ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="muted text-sm">
          {ready
            ? "Tot ce vezi mai jos funcționează și fără conexiune."
            : "Se încarcă spațiul tău de lucru…"}
        </p>
      </div>

      <Link
        href="/inspect/new"
        className="flex min-h-[76px] items-center gap-4 rounded-2xl bg-brand-700 px-5 text-white transition-colors hover:bg-brand-800"
      >
        <ClipboardCheck size={28} aria-hidden />
        <span className="flex-1">
          <span className="block text-lg font-semibold">Începe o inspecție</span>
          <span className="block text-sm text-brand-100">
            Alege un șablon și pornește — nu ai nevoie de semnal
          </span>
        </span>
        <ArrowRight size={22} aria-hidden />
      </Link>

      {/* Anything not yet on the server gets top billing. */}
      {unsynced.length > 0 && (
        <section>
          <SectionHeading
            title="În așteptarea sincronizării"
            hint="Salvate pe acest dispozitiv până când serverul confirmă primirea"
          />
          <div className="space-y-2">
            {unsynced.map((d) => (
              <UnsyncedRow key={d.id} draft={d} />
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeading
          title="În curs"
          hint={activeDrafts.length ? "Continuă de unde ai rămas" : undefined}
          right={
            activeDrafts.length > 0 ? (
              <Link href="/inspect/new">
                <Button size="sm" variant="ghost">
                  <Plus size={15} /> Nouă
                </Button>
              </Link>
            ) : undefined
          }
        />
        {drafts === undefined ? (
          <Card className="flex items-center gap-2 p-4 text-sm">
            <Spinner /> Se verifică dispozitivul…
          </Card>
        ) : activeDrafts.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={26} />}
            title="Nicio inspecție în curs"
            body="Începe una mai sus. Ciornele se salvează automat după fiecare răspuns și rezistă la închiderea browserului sau la descărcarea bateriei."
          />
        ) : (
          <div className="space-y-2">
            {activeDrafts.map((d) => (
              <DraftRow key={d.id} draft={d} />
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeading
          title="Acțiunile mele deschise"
          right={
            <Link href="/actions" className="text-sm font-medium text-brand-700 dark:text-brand-300">
              Vezi toate
            </Link>
          }
        />
        {myActions === undefined ? (
          <Card className="flex items-center gap-2 p-4 text-sm">
            <Spinner /> Se încarcă…
          </Card>
        ) : myActions.length === 0 ? (
          <EmptyState
            icon={<Wrench size={26} />}
            title="Nu ai nimic alocat"
            body="Acțiunile corective generate în timpul inspecțiilor apar aici."
          />
        ) : (
          <div className="space-y-2">
            {myActions.map((a) => {
              const due = dueLabel(a.dueDate);
              return (
                <Link key={a.id} href={`/actions/${a.id}`}>
                  <Card className="flex items-center gap-3 p-3.5 hover:bg-[var(--surface-2)]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {a.title}
                      </span>
                      <span className="muted mt-0.5 block truncate text-xs">
                        {a.siteName}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <PriorityBadge priority={a.priority} />
                      <span
                        className={`text-xs font-medium ${
                          due.tone === "overdue"
                            ? "text-rose-600 dark:text-rose-400"
                            : due.tone === "today"
                              ? "text-amber-600 dark:text-amber-400"
                              : "muted"
                        }`}
                      >
                        {due.text}
                      </span>
                    </span>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <SectionHeading
          title="Inspecții recente"
          right={
            <Link href="/inspections" className="text-sm font-medium text-brand-700 dark:text-brand-300">
              Vezi toate
            </Link>
          }
        />
        {recent === undefined || recent.length === 0 ? (
          <EmptyState icon={<FileText size={26} />} title="Încă nicio inspecție" />
        ) : (
          <div className="space-y-2">
            {recent.map((i) => (
              <Link key={i.id} href={`/inspections/${i.id}`}>
                <Card className="flex items-center gap-3 p-3.5 hover:bg-[var(--surface-2)]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {i.templateTitle}
                    </span>
                    <span className="muted mt-0.5 block truncate text-xs">
                      {i.siteName} · {i.inspectorName} · {relativeTime(i.submittedAt)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {i.failedCount > 0 && (
                      <Badge tone="red">{i.failedCount} neconformități</Badge>
                    )}
                    <ScorePill percent={i.scorePercent} passed={i.passed} size="sm" />
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function DraftRow({ draft }: { draft: InspectionDraft }) {
  const answered = Object.keys(draft.answers ?? {}).length;
  return (
    <Link href={`/inspect/${draft.id}`}>
      <Card className="flex items-center gap-3 border-l-4 border-l-amber-500 p-3.5 hover:bg-[var(--surface-2)]">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {draft.templateTitle}
          </span>
          <span className="muted mt-0.5 block truncate text-xs">
            {draft.siteName || "Fără locație"} · {answered} răspunsuri ·{" "}
            {relativeTime(draft.updatedAt)}
          </span>
        </span>
        <Badge tone="amber">Ciornă</Badge>
      </Card>
    </Link>
  );
}

function UnsyncedRow({ draft }: { draft: InspectionDraft }) {
  const failed = draft.syncState === "failed";
  return (
    <Card
      className={`flex items-center gap-3 border-l-4 p-3.5 ${
        failed ? "border-l-rose-500" : "border-l-sky-500"
      }`}
    >
      <CloudOff size={18} className="muted shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {draft.templateTitle}
        </span>
        <span className="muted mt-0.5 block truncate text-xs">
          {failed
            ? (draft.syncError ?? "Sincronizare eșuată — se va reîncerca")
            : `Trimisă ${relativeTime(draft.submittedAt)} · în coadă`}
        </span>
      </span>
      <Badge tone={failed ? "red" : "blue"}>
        {failed
          ? "Eșuată"
          : draft.syncState === "syncing"
            ? "Se sincronizează"
            : "În coadă"}
      </Badge>
    </Card>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bună dimineața";
  if (h < 18) return "Bună ziua";
  return "Bună seara";
}
