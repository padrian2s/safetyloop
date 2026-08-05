import Link from "next/link";
import { AlertTriangle, CheckCircle2, ClipboardList, Clock } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { can } from "@/lib/types";
import { BarRow, ColumnChart, Sparkline } from "@/components/charts";
import { Card, ScorePill, SectionHeading } from "@/components/ui";

export const dynamic = "force-dynamic";

const DAY = 86400000;

export default async function DashboardPage() {
  const user = await requireRole(can.viewDashboard);
  const orgId = user.orgId;
  const now = new Date();
  const from90 = new Date(now.getTime() - 90 * DAY);
  const from30 = new Date(now.getTime() - 30 * DAY);
  const prev30 = new Date(now.getTime() - 60 * DAY);

  const [
    inspections90,
    count30,
    countPrev30,
    openActions,
    overdueActions,
    closedActions,
    topFailures,
    siteRows,
  ] = await Promise.all([
    prisma.inspection.findMany({
      where: { orgId, submittedAt: { gte: from90 } },
      select: { submittedAt: true, scorePercent: true, siteName: true, passed: true },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.inspection.count({ where: { orgId, submittedAt: { gte: from30 } } }),
    prisma.inspection.count({
      where: { orgId, submittedAt: { gte: prev30, lt: from30 } },
    }),
    prisma.action.count({ where: { orgId, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.action.count({
      where: {
        orgId,
        status: { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] },
        dueDate: { lt: now },
      },
    }),
    prisma.action.findMany({
      where: { orgId, status: "VERIFIED", closedAt: { not: null } },
      select: { closedAt: true, dueDate: true, createdAt: true },
    }),
    prisma.response.groupBy({
      by: ["questionText"],
      where: { isFailure: true, inspection: { orgId, submittedAt: { gte: from90 } } },
      _count: { _all: true },
      orderBy: { _count: { questionText: "desc" } },
      take: 8,
    }),
    prisma.inspection.groupBy({
      by: ["siteName"],
      where: { orgId, submittedAt: { gte: from90 }, scorePercent: { not: null } },
      _avg: { scorePercent: true },
      _count: { _all: true },
    }),
  ]);

  // ------------------------------------------------------------ derived

  const scored = inspections90.filter((i) => i.scorePercent !== null);
  const avgScore =
    scored.length > 0
      ? scored.reduce((s, i) => s + (i.scorePercent ?? 0), 0) / scored.length
      : null;

  const onTime = closedActions.filter(
    (a) => a.dueDate && a.closedAt && a.closedAt <= a.dueDate,
  ).length;
  const onTimeRate =
    closedActions.length > 0 ? (onTime / closedActions.length) * 100 : null;

  const medianCloseDays = median(
    closedActions
      .filter((a) => a.closedAt)
      .map((a) => (a.closedAt!.getTime() - a.createdAt.getTime()) / DAY),
  );

  // Weekly score trend, oldest first.
  const weeks = 12;
  const trend: { x: string; y: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const start = new Date(now.getTime() - (w + 1) * 7 * DAY);
    const end = new Date(now.getTime() - w * 7 * DAY);
    const bucket = scored.filter(
      (i) => i.submittedAt >= start && i.submittedAt < end,
    );
    if (bucket.length) {
      trend.push({
        x: start.toISOString().slice(5, 10),
        y: bucket.reduce((s, i) => s + (i.scorePercent ?? 0), 0) / bucket.length,
      });
    }
  }

  // Inspection volume by week.
  const volume: { label: string; value: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const start = new Date(now.getTime() - (w + 1) * 7 * DAY);
    const end = new Date(now.getTime() - w * 7 * DAY);
    volume.push({
      label: start.toISOString().slice(5, 10),
      value: inspections90.filter((i) => i.submittedAt >= start && i.submittedAt < end)
        .length,
    });
  }

  const maxFailure = Math.max(...topFailures.map((f) => f._count._all), 1);
  const sites = siteRows
    .map((s) => ({
      name: s.siteName || "Fără locație",
      avg: s._avg.scorePercent ?? 0,
      count: s._count._all,
    }))
    .sort((a, b) => a.avg - b.avg);

  const delta = countPrev30 > 0 ? ((count30 - countPrev30) / countPrev30) * 100 : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Panou de control</h1>
        <p className="muted text-sm">Ultimele 90 de zile · {user.org.name}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={<ClipboardList size={17} />}
          label="Inspecții (30 z)"
          value={String(count30)}
          hint={
            delta === null
              ? undefined
              : `${delta >= 0 ? "+" : ""}${delta.toFixed(0)}% față de 30 z anterioare`
          }
          tone={delta !== null && delta < 0 ? "bad" : "good"}
        />
        <Kpi
          icon={<CheckCircle2 size={17} />}
          label="Scor mediu"
          value={avgScore === null ? "—" : `${avgScore.toFixed(0)}%`}
          hint={`${scored.length} inspecții punctate`}
          tone={avgScore !== null && avgScore >= 85 ? "good" : "warn"}
        />
        <Kpi
          icon={<AlertTriangle size={17} />}
          label="Acțiuni deschise"
          value={String(openActions)}
          hint={`${overdueActions} cu termen depășit`}
          tone={overdueActions > 0 ? "bad" : "good"}
        />
        <Kpi
          icon={<Clock size={17} />}
          label="Închise în termen"
          value={onTimeRate === null ? "—" : `${onTimeRate.toFixed(0)}%`}
          hint={
            medianCloseDays === null
              ? undefined
              : `mediană ${medianCloseDays.toFixed(1)} zile până la închidere`
          }
          tone={onTimeRate !== null && onTimeRate >= 70 ? "good" : "warn"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeading
            title="Evoluția scorului mediu"
            hint="Media săptămânală pe toate șabloanele punctate"
            right={avgScore !== null ? <ScorePill percent={avgScore} /> : undefined}
          />
          <Sparkline points={trend} label="Scorul mediu al inspecțiilor pe săptămâni" />
          <div className="muted mt-1 flex justify-between text-xs">
            <span>{trend[0]?.x}</span>
            <span>{trend[trend.length - 1]?.x}</span>
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeading title="Volum de inspecții" hint="Finalizate pe săptămână" />
          <ColumnChart data={volume} label="Inspecții finalizate pe săptămână" />
        </Card>
      </div>

      <Card className="p-5">
        <SectionHeading
          title="Neconformități recurente"
          hint="Întrebările care pică cel mai des — acolo merită următoarea intervenție"
        />
        {topFailures.length === 0 ? (
          <p className="muted text-sm">Nicio neconformitate în această perioadă.</p>
        ) : (
          <div className="space-y-2.5">
            {topFailures.map((f) => (
              <BarRow
                key={f.questionText}
                label={f.questionText}
                value={f._count._all}
                max={maxFailure}
                tone="rose"
              />
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <SectionHeading
          title="Locații după scorul mediu"
          hint="Cele mai slabe primele — acolo se concentrează riscul"
        />
        {sites.length === 0 ? (
          <p className="muted text-sm">Încă nicio inspecție punctată.</p>
        ) : (
          <div className="scroll-x">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="muted border-b border-[var(--border)] text-left text-xs uppercase tracking-wide">
                  <th className="pb-2 font-medium">Locație</th>
                  <th className="pb-2 text-right font-medium">Inspecții</th>
                  <th className="pb-2 text-right font-medium">Scor mediu</th>
                  <th className="pb-2 pl-4 font-medium">Distribuție</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {sites.map((s) => (
                  <tr key={s.name}>
                    <td className="py-2.5 font-medium">{s.name}</td>
                    <td className="py-2.5 text-right tabular-nums">{s.count}</td>
                    <td className="py-2.5 text-right">
                      <ScorePill percent={s.avg} passed={s.avg >= 80} size="sm" />
                    </td>
                    <td className="w-1/3 py-2.5 pl-4">
                      <span className="block h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${s.avg}%`,
                            background:
                              s.avg >= 90
                                ? "#059669"
                                : s.avg >= 80
                                  ? "#f59e0b"
                                  : "#e11d48",
                          }}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/actions"
          className="text-sm font-medium text-brand-700 dark:text-brand-300"
        >
          Vezi acțiunile deschise →
        </Link>
        <span className="muted">·</span>
        <a
          href="/api/export/inspections"
          download
          className="text-sm font-medium text-brand-700 dark:text-brand-300"
        >
          Exportă toate răspunsurile în CSV →
        </a>
      </div>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: "good" | "warn" | "bad";
}) {
  return (
    <Card className="p-4">
      <div className="muted flex items-center gap-1.5 text-xs font-medium">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p
        className={`mt-1.5 text-2xl font-bold tabular-nums ${
          tone === "bad"
            ? "text-rose-600"
            : tone === "warn"
              ? "text-amber-600"
              : ""
        }`}
      >
        {value}
      </p>
      {hint && <p className="muted mt-0.5 text-xs">{hint}</p>}
    </Card>
  );
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
