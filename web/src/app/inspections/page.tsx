"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { CheckCircle2, ClipboardList, Download } from "lucide-react";
import { useApp } from "@/components/app-providers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ResultCount,
  ScorePill,
  SearchInput,
  Spinner,
  inputClass,
} from "@/components/ui";
import { db } from "@/lib/offline/db";
import { formatDateTime, matchesQuery, relativeTime } from "@/lib/utils";
import type { InspectionDraft } from "@/lib/types";

interface MirrorInspection {
  id: string;
  templateTitle: string;
  templateCategory: string;
  siteName: string;
  inspectorName: string;
  submittedAt: string;
  scorePercent: number | null;
  passed: boolean | null;
  failedCount: number;
  actionCount: number;
}

export default function InspectionsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <InspectionsList />
    </Suspense>
  );
}

function InspectionsList() {
  const searchParams = useSearchParams();
  const justSubmitted = searchParams.get("submitted") === "1";
  const { bootstrap } = useApp();
  const [query, setQuery] = useState("");
  const [site, setSite] = useState("");
  const [template, setTemplate] = useState("");

  const inspections = useLiveQuery(async () => {
    const row = await db().mirror.get("inspections");
    return (row?.value ?? []) as MirrorInspection[];
  }, []);

  const local = useLiveQuery(async () => {
    const all = await db().drafts.toArray();
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, []);

  const filtered = useMemo(
    () =>
      (inspections ?? []).filter((i) => {
        if (site && i.siteName !== site) return false;
        if (template && i.templateTitle !== template) return false;
        return matchesQuery(
          query,
          i.templateTitle,
          i.templateCategory,
          i.siteName,
          i.inspectorName,
        );
      }),
    [inspections, query, site, template],
  );

  const siteNames = useMemo(
    () => Array.from(new Set((inspections ?? []).map((i) => i.siteName))).sort(),
    [inspections],
  );
  const templateNames = useMemo(
    () => Array.from(new Set((inspections ?? []).map((i) => i.templateTitle))).sort(),
    [inspections],
  );

  return (
    <div className="space-y-5">
      {justSubmitted && (
        <Card className="flex items-start gap-3 border-emerald-400 bg-emerald-500/8 p-4">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
          <div>
            <p className="font-semibold">Inspecție trimisă</p>
            <p className="muted text-sm">
              Rămâne pe acest dispozitiv până când serverul o confirmă. Urmărește
              bara de sincronizare — dispare imediat ce încărcarea este confirmată.
            </p>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inspecții</h1>
          <p className="muted text-sm">
            {bootstrap
              ? `${bootstrap.templates.length} șabloane disponibile`
              : "Se încarcă…"}
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/api/export/inspections" download>
            <Button size="sm">
              <Download size={15} /> Export CSV
            </Button>
          </a>
          <Link href="/inspect/new">
            <Button size="sm" variant="primary">
              Începe inspecția
            </Button>
          </Link>
        </div>
      </div>

      {/* Local-only records first — they exist nowhere else yet. */}
      {(local ?? []).length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide muted">
            Pe acest dispozitiv
          </h2>
          <div className="space-y-2">
            {(local ?? []).map((d) => (
              <LocalRow key={d.id} draft={d} />
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Caută după șablon, locație, inspector…"
          label="Caută inspecții"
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
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          aria-label="Filtrează după șablon"
          className={inputClass}
        >
          <option value="">Toate șabloanele</option>
          {templateNames.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {(inspections ?? []).length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <ResultCount
            shown={filtered.length}
            total={(inspections ?? []).length}
            noun="inspecție"
            nounPlural="inspecții"
          />
          {(query || site || template) && (
            <button
              onClick={() => {
                setQuery("");
                setSite("");
                setTemplate("");
              }}
              className="text-sm font-medium text-brand-700 dark:text-brand-300"
            >
              Renunță la filtre
            </button>
          )}
        </div>
      )}

      {inspections === undefined ? (
        <Card className="flex items-center gap-2 p-5 text-sm">
          <Spinner /> Se încarcă…
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={26} />}
          title={
            (inspections ?? []).length > 0
              ? "Niciun rezultat"
              : "Nicio inspecție încă"
          }
          body={
            (inspections ?? []).length > 0
              ? `Nicio inspecție nu corespunde${query ? ` căutării „${query}”` : " filtrelor"}.`
              : "Începe o inspecție nouă din butonul de mai sus."
          }
        />
      ) : (
        <ul className="space-y-2">
          {filtered.map((i) => (
            <li key={i.id}>
              <Link href={`/inspections/${i.id}`}>
                <Card className="p-4 hover:bg-[var(--surface-2)]">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{i.templateTitle}</p>
                      <p className="muted mt-0.5 truncate text-sm">
                        {i.siteName} · {i.inspectorName}
                      </p>
                      <p className="muted mt-1 text-xs">
                        {formatDateTime(i.submittedAt)} ({relativeTime(i.submittedAt)})
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <ScorePill percent={i.scorePercent} passed={i.passed} />
                      <div className="flex gap-1.5">
                        {i.failedCount > 0 && (
                          <Badge tone="red">{i.failedCount} neconformități</Badge>
                        )}
                        {i.actionCount > 0 && (
                          <Badge tone="amber">
                            {i.actionCount}{" "}
                            {i.actionCount === 1 ? "acțiune" : "acțiuni"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LocalRow({ draft }: { draft: InspectionDraft }) {
  const isDraft = draft.syncState === "draft";
  const failed = draft.syncState === "failed";
  return (
    <Card
      className={`flex items-center gap-3 border-l-4 p-3.5 ${
        failed ? "border-l-rose-500" : isDraft ? "border-l-amber-500" : "border-l-sky-500"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{draft.templateTitle}</p>
        <p className="muted mt-0.5 truncate text-xs">
          {draft.siteName || "Fără locație"} · {relativeTime(draft.updatedAt)}
          {failed && draft.syncError ? ` · ${draft.syncError}` : ""}
        </p>
      </div>
      {isDraft ? (
        <Link href={`/inspect/${draft.id}`}>
          <Button size="sm" variant="primary">
            Continuă
          </Button>
        </Link>
      ) : (
        <Badge tone={failed ? "red" : "blue"}>
          {failed
            ? "Sincronizare eșuată"
            : draft.syncState === "syncing"
              ? "Se sincronizează"
              : "În coadă"}
        </Badge>
      )}
    </Card>
  );
}
