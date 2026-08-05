import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ReportToolbar } from "@/components/report-toolbar";
import { formatDateTime } from "@/lib/utils";
import {
  ACTION_PRIORITY_LABEL,
  ACTION_STATUS_LABEL,
  type ActionPriority,
  type ActionStatus,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function InspectionReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const inspection = await prisma.inspection.findFirst({
    where: { id, orgId: user.orgId },
    include: {
      responses: { orderBy: { order: "asc" }, include: { media: true } },
      signatures: true,
      actions: { include: { media: true }, orderBy: { priority: "desc" } },
    },
  });

  if (!inspection) notFound();

  const failed = inspection.responses.filter((r) => r.isFailure);
  const sections = groupBySection(inspection.responses);
  const durationMin = Math.max(
    1,
    Math.round(
      (inspection.submittedAt.getTime() - inspection.startedAt.getTime()) / 60000,
    ),
  );

  return (
    <article className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/inspections"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 dark:text-brand-300"
        >
          <ArrowLeft size={16} /> Toate inspecțiile
        </Link>
        <ReportToolbar inspectionId={inspection.id} />
      </div>

      {/* ---------------------------------------------------------- header */}
      <header className="avoid-break mb-6 border-b border-[var(--border)] pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              {user.org.name}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              {inspection.templateTitle}
            </h1>
            <p className="muted mt-1 text-sm">{inspection.templateCategory}</p>
          </div>

          {inspection.scorePercent !== null && (
            <div className="text-right">
              <p
                className={`text-4xl font-bold tabular-nums ${
                  inspection.passed ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {inspection.scorePercent.toFixed(0)}%
              </p>
              <p
                className={`text-sm font-semibold ${
                  inspection.passed ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {inspection.passed ? "CONFORM" : "NECONFORM"}
              </p>
              <p className="muted text-xs tabular-nums">
                {inspection.score?.toFixed(0)} / {inspection.maxScore?.toFixed(0)} pct
              </p>
            </div>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <Meta label="Locație" value={inspection.siteName || "—"} />
          <Meta label="Inspector" value={inspection.inspectorName} />
          <Meta label="Trimisă" value={formatDateTime(inspection.submittedAt)} />
          <Meta label="Durată" value={`${durationMin} min`} />
          <Meta label="Întrebări" value={String(inspection.responses.length)} />
          <Meta label="Neconformități" value={String(failed.length)} />
          <Meta label="Acțiuni generate" value={String(inspection.actions.length)} />
          <Meta
            label="Coordonate"
            value={
              inspection.latitude
                ? `${inspection.latitude.toFixed(5)}, ${inspection.longitude?.toFixed(5)}`
                : "Nepreluate"
            }
          />
        </dl>
      </header>

      {/* ------------------------------------------------- failed summary */}
      {failed.length > 0 && (
        <section className="avoid-break mb-6 rounded-xl border border-rose-300 bg-rose-500/6 p-4">
          <h2 className="mb-2.5 font-semibold text-rose-700 dark:text-rose-300">
            Neconformități ({failed.length})
          </h2>
          <ul className="space-y-1.5 text-sm">
            {failed.map((r) => (
              <li key={r.id} className="flex gap-2">
                <span className="shrink-0 text-rose-500">✕</span>
                <span>
                  <span className="muted">{r.sectionTitle} — </span>
                  {r.questionText}
                  {r.notes && <span className="muted italic"> · {r.notes}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* -------------------------------------------------------- actions */}
      {inspection.actions.length > 0 && (
        <section className="avoid-break mb-6">
          <h2 className="mb-2.5 text-lg font-semibold">
            Acțiuni corective ({inspection.actions.length})
          </h2>
          <div className="space-y-2">
            {inspection.actions.map((a) => (
              <div key={a.id} className="avoid-break rounded-xl border border-[var(--border)] p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-medium">{a.title}</p>
                  <span className="text-xs font-semibold uppercase">
                    {ACTION_PRIORITY_LABEL[a.priority as ActionPriority] ?? a.priority}
                    {" · "}
                    {ACTION_STATUS_LABEL[a.status as ActionStatus] ?? a.status}
                  </span>
                </div>
                {a.description && <p className="muted mt-1 text-sm">{a.description}</p>}
                <p className="muted mt-1.5 text-xs">
                  Responsabil: {a.assigneeName || "nealocat"} · termen{" "}
                  {a.dueDate ? formatDateTime(a.dueDate) : "nestabilit"}
                </p>
                {a.media.length > 0 && <MediaStrip media={a.media} />}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* --------------------------------------------------------- detail */}
      <section className="space-y-6">
        <h2 className="text-lg font-semibold">Înregistrare completă</h2>
        {sections.map((section) => (
          <div key={section.id} className="avoid-break">
            <h3 className="mb-2 border-b border-[var(--border)] pb-1.5 font-semibold">
              {section.title}
            </h3>
            <div className="divide-y divide-[var(--border)]">
              {section.responses.map((r) => (
                <div key={r.id} className="avoid-break py-3">
                  <div className="flex items-start justify-between gap-4">
                    <p className="min-w-0 flex-1 text-sm">{r.questionText}</p>
                    <p
                      className={`shrink-0 text-sm font-semibold ${
                        r.isFailure
                          ? "text-rose-600"
                          : r.isNA
                            ? "muted"
                            : "text-emerald-700 dark:text-emerald-400"
                      }`}
                    >
                      {r.label || "—"}
                    </p>
                  </div>
                  {r.notes && (
                    <p className="muted mt-1 text-sm italic">Notă: {r.notes}</p>
                  )}
                  {r.media.length > 0 && <MediaStrip media={r.media} />}
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* ----------------------------------------------------- signatures */}
      {inspection.signatures.length > 0 && (
        <section className="avoid-break mt-8 border-t border-[var(--border)] pt-5">
          <h2 className="mb-3 text-lg font-semibold">Semnături</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {inspection.signatures.map((s) => (
              <div key={s.id}>
                <div className="rounded-lg border border-[var(--border)] bg-white p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.dataUrl}
                    alt={`Semnătură ${s.role}`}
                    className="h-20 w-full object-contain"
                  />
                </div>
                <p className="mt-1.5 text-sm font-medium">{s.signerName}</p>
                <p className="muted text-xs">
                  {s.role} · {formatDateTime(s.signedAt)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="muted mt-8 border-t border-[var(--border)] pt-4 text-xs">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Raport generat la {formatDateTime(new Date())} · {user.org.name}
          </span>
          <span>ID inspecție: {inspection.id}</span>
          <span>Înregistrată pe {inspection.device || "dispozitiv necunoscut"}</span>
        </p>
        {inspection.latitude && (
          <p className="mt-1 flex items-center gap-1">
            <MapPin size={11} aria-hidden />
            Locație preluată în momentul inspecției.
          </p>
        )}
      </footer>
    </article>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="muted text-xs uppercase tracking-wide">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

function MediaStrip({ media }: { media: { id: string; dataUrl: string }[] }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {media.map((m) => (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          key={m.id}
          src={m.dataUrl}
          alt="Dovadă din inspecție"
          className="h-28 w-28 rounded-lg border border-[var(--border)] object-cover"
        />
      ))}
    </div>
  );
}

function groupBySection<T extends { sectionId: string; sectionTitle: string }>(
  responses: T[],
): { id: string; title: string; responses: T[] }[] {
  const map = new Map<string, { id: string; title: string; responses: T[] }>();
  for (const r of responses) {
    if (!map.has(r.sectionId)) {
      map.set(r.sectionId, { id: r.sectionId, title: r.sectionTitle, responses: [] });
    }
    map.get(r.sectionId)!.responses.push(r);
  }
  return Array.from(map.values());
}
