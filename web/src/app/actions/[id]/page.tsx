import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { ActionWorkflow } from "@/components/action-workflow";
import { Avatar, Badge, Card, PriorityBadge, StatusBadge } from "@/components/ui";
import { dueLabel, formatDateTime, relativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ActionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const [action, people] = await Promise.all([
    prisma.action.findFirst({
      where: { id, orgId: user.orgId },
      include: {
        media: true,
        comments: { orderBy: { createdAt: "asc" } },
        inspection: {
          select: { id: true, templateTitle: true, siteName: true, submittedAt: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { orgId: user.orgId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!action) notFound();

  const due = dueLabel(action.dueDate);
  const overdue = due.tone === "overdue" && action.status !== "VERIFIED";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href="/actions"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 dark:text-brand-300"
      >
        <ArrowLeft size={16} /> Toate acțiunile
      </Link>

      <Card className={overdue ? "border-l-4 border-l-rose-500 p-5" : "p-5"}>
        <div className="flex flex-wrap items-center gap-2">
          <PriorityBadge priority={action.priority} />
          <StatusBadge status={action.status} />
          <span
            className={`text-sm font-semibold ${
              overdue ? "text-rose-600" : due.tone === "today" ? "text-amber-600" : "muted"
            }`}
          >
            {due.text}
          </span>
        </div>

        <h1 className="mt-3 text-xl font-bold leading-snug">{action.title}</h1>
        {action.description && (
          <p className="muted mt-2 whitespace-pre-wrap text-sm">{action.description}</p>
        )}

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          <Meta
            label="Responsabil"
            value={action.assigneeName || "Fără responsabil"}
          />
          <Meta label="Ridicată de" value={action.createdByName} />
          <Meta label="Locație" value={action.siteName || "—"} />
          <Meta label="Ridicată la" value={formatDateTime(action.createdAt)} />
          <Meta
            label="Termen"
            value={action.dueDate ? formatDateTime(action.dueDate) : "Fără termen"}
          />
          <Meta
            label="Închisă"
            value={action.closedAt ? formatDateTime(action.closedAt) : "—"}
          />
        </dl>

        {action.inspection && (
          <Link
            href={`/inspections/${action.inspection.id}`}
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-[var(--border)] p-3 text-sm hover:bg-[var(--surface-2)]"
          >
            <FileText size={17} className="muted shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {action.inspection.templateTitle}
              </span>
              <span className="muted block truncate text-xs">
                {action.questionText || action.inspection.siteName} ·{" "}
                {relativeTime(action.inspection.submittedAt)}
              </span>
            </span>
            <Badge tone="slate">Sursă</Badge>
          </Link>
        )}

        {action.media.length > 0 && (
          <div className="mt-4">
            <p className="muted mb-2 text-xs font-semibold uppercase tracking-wide">
              Dovezi
            </p>
            <div className="flex flex-wrap gap-2">
              {action.media.map((m) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={m.id}
                  src={m.dataUrl}
                  alt="Dovadă pentru acțiune"
                  className="h-28 w-28 rounded-lg border border-[var(--border)] object-cover"
                />
              ))}
            </div>
          </div>
        )}

        {action.closureNote && (
          <div className="mt-4 rounded-xl border border-emerald-400/50 bg-emerald-500/8 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              Notă de închidere
            </p>
            <p className="mt-1 text-sm">{action.closureNote}</p>
          </div>
        )}
      </Card>

      <ActionWorkflow
        action={{
          id: action.id,
          status: action.status,
          priority: action.priority,
          assigneeId: action.assigneeId,
          dueDate: action.dueDate?.toISOString().slice(0, 10) ?? "",
          closureNote: action.closureNote,
          mediaCount: action.media.length,
        }}
        people={people}
        currentUserId={user.id}
      />

      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Istoric</h2>
        {action.comments.length === 0 ? (
          <p className="muted text-sm">Încă nicio activitate.</p>
        ) : (
          <ol className="space-y-3">
            {action.comments.map((c) => (
              <li key={c.id} className="flex gap-2.5">
                <Avatar name={c.authorName} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-medium">{c.authorName}</span>{" "}
                    {c.kind === "status" ? (
                      <span className="muted">{c.body}</span>
                    ) : (
                      <span className="muted text-xs">
                        · {relativeTime(c.createdAt)}
                      </span>
                    )}
                  </p>
                  {c.kind === "comment" && (
                    <p className="mt-0.5 whitespace-pre-wrap text-sm">{c.body}</p>
                  )}
                  {c.kind === "status" && (
                    <p className="muted text-xs">{relativeTime(c.createdAt)}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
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
