import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isResponse, requireApiUser } from "@/lib/api-auth";
import { evaluateResponse, scoreInspection, visibleQuestions, visibleSections } from "@/lib/scoring";
import { notifyAuditFailure } from "@/lib/notify";
import type { ActionPriority, InspectionDraft, TemplateBody } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 200);
  const siteId = searchParams.get("siteId");
  const templateId = searchParams.get("templateId");
  const mine = searchParams.get("mine") === "1";

  const inspections = await prisma.inspection.findMany({
    where: {
      orgId: user.orgId,
      ...(siteId ? { siteId } : {}),
      ...(templateId ? { templateId } : {}),
      ...(mine ? { inspectorId: user.id } : {}),
    },
    orderBy: { submittedAt: "desc" },
    take: limit,
    select: {
      id: true,
      templateTitle: true,
      templateCategory: true,
      siteName: true,
      inspectorName: true,
      submittedAt: true,
      scorePercent: true,
      passed: true,
      _count: { select: { actions: true, responses: true } },
    },
  });

  const failedCounts = await prisma.response.groupBy({
    by: ["inspectionId"],
    where: { inspectionId: { in: inspections.map((i) => i.id) }, isFailure: true },
    _count: { _all: true },
  });
  const failedMap = new Map(failedCounts.map((f) => [f.inspectionId, f._count._all]));

  return NextResponse.json(
    inspections.map((i) => ({
      id: i.id,
      templateTitle: i.templateTitle,
      templateCategory: i.templateCategory,
      siteName: i.siteName,
      inspectorName: i.inspectorName,
      submittedAt: i.submittedAt.toISOString(),
      scorePercent: i.scorePercent,
      passed: i.passed,
      actionCount: i._count.actions,
      responseCount: i._count.responses,
      failedCount: failedMap.get(i.id) ?? 0,
    })),
  );
}

/**
 * Sync endpoint. Idempotent by design: the draft's client-generated UUID is the
 * Inspection primary key, so a retried POST after a dropped response is a no-op
 * rather than a duplicate. This is what lets the client retry safely forever.
 */
export async function POST(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  let draft: InspectionDraft;

  try {
    draft = (await req.json()) as InspectionDraft;
  } catch {
    return NextResponse.json({ error: "Corpul cererii nu este JSON valid" }, { status: 400 });
  }

  if (!draft?.id || !draft.templateVersionId) {
    return NextResponse.json(
      { error: "Ciornei îi lipsește id-ul sau versiunea șablonului" },
      { status: 400 },
    );
  }

  const existing = await prisma.inspection.findUnique({ where: { id: draft.id } });
  if (existing) {
    return NextResponse.json({ id: existing.id, status: "already-synced" });
  }

  const version = await prisma.templateVersion.findUnique({
    where: { id: draft.templateVersionId },
    include: { template: true },
  });
  if (!version || version.template.orgId !== user.orgId) {
    return NextResponse.json(
      { error: "Versiune de șablon necunoscută — această ciornă nu poate fi acceptată" },
      { status: 400 },
    );
  }

  // Score server-side from the frozen template body. Never trust a client score.
  const body = JSON.parse(version.bodyJson) as TemplateBody;
  const answers = draft.answers ?? {};
  const scored = scoreInspection(body, answers);

  const inspectorId = draft.inspectorId || user.id;
  const inspector =
    (await prisma.user.findFirst({ where: { id: inspectorId, orgId: user.orgId } })) ??
    user;

  /** Collected inside the transaction, dispatched only once it commits. */
  const pendingNotifications: {
    assigneeId: string;
    actionId: string;
    questionText: string;
    priority: ActionPriority;
    dueDate: Date | null;
  }[] = [];

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.inspection.create({
          data: {
            id: draft.id,
            orgId: user.orgId,
            templateId: version.templateId,
            templateVersionId: version.id,
            templateTitle: version.template.title,
            templateCategory: version.template.category,
            siteId: draft.siteId || null,
            siteName: draft.siteName ?? "",
            inspectorId: inspector.id,
            inspectorName: inspector.name,
            startedAt: draft.startedAt ? new Date(draft.startedAt) : new Date(),
            submittedAt: draft.submittedAt ? new Date(draft.submittedAt) : new Date(),
            syncedAt: new Date(),
            score: body.scoring.enabled ? scored.score : null,
            maxScore: body.scoring.enabled ? scored.maxScore : null,
            scorePercent: body.scoring.enabled ? scored.percent : null,
            passed: body.scoring.enabled ? scored.passed : null,
            latitude: draft.latitude ?? null,
            longitude: draft.longitude ?? null,
            device: (req.headers.get("user-agent") ?? "").slice(0, 180),
          },
        });

        let order = 0;
        for (const section of visibleSections(body, answers)) {
          for (const question of visibleQuestions(section, answers)) {
            const answer = answers[question.id];
            if (!answer) continue;
            const ev = evaluateResponse(question, answer);

            const response = await tx.response.create({
              data: {
                inspectionId: draft.id,
                sectionId: section.id,
                sectionTitle: section.title,
                questionId: question.id,
                questionText: question.text,
                questionType: question.type,
                order: order++,
                valueJson: JSON.stringify(answer.value ?? null),
                label: ev.label,
                notes: answer.notes ?? "",
                isFailure: ev.isFailure,
                isNA: ev.isNA,
                score: ev.score,
                maxScore: ev.maxScore,
              },
            });

            for (const dataUrl of answer.photos ?? []) {
              await tx.media.create({
                data: { responseId: response.id, kind: "photo", dataUrl },
              });
            }

            if (answer.action) {
              const a = answer.action;
              // Fall back to the question's designated owner when the inspector
              // did not pick someone — that is the whole point of defining a
              // responsible person on the checklist line.
              const assigneeId = a.assigneeId || question.defaultAssigneeId;
              const assignee = assigneeId
                ? await tx.user.findFirst({
                    where: { id: assigneeId, orgId: user.orgId, active: true },
                  })
                : null;

              const priority = (a.priority ?? question.autoActionPriority ?? "MEDIUM") as ActionPriority;
              const dueDate = a.dueDate ? new Date(a.dueDate) : null;

              const action = await tx.action.create({
                data: {
                  orgId: user.orgId,
                  title: a.title || question.text,
                  description: a.description ?? "",
                  priority,
                  status: "OPEN",
                  inspectionId: draft.id,
                  responseId: response.id,
                  questionText: question.text,
                  siteName: draft.siteName ?? "",
                  assigneeId: assignee?.id ?? null,
                  assigneeName: assignee?.name ?? "",
                  createdById: inspector.id,
                  createdByName: inspector.name,
                  dueDate,
                },
              });

              for (const dataUrl of a.photos ?? []) {
                await tx.media.create({
                  data: { actionId: action.id, kind: "photo", dataUrl },
                });
              }

              // Queue the notification; dispatched after the transaction commits
              // so a notification can never reference an action that rolled back.
              if (assignee) {
                pendingNotifications.push({
                  assigneeId: assignee.id,
                  actionId: action.id,
                  questionText: question.text,
                  priority,
                  dueDate,
                });
              }
            }
          }
        }

        for (const [sigId, sig] of Object.entries(draft.signatures ?? {})) {
          const meta = body.signatures.find((s) => s.id === sigId);
          await tx.signature.create({
            data: {
              inspectionId: draft.id,
              role: meta?.role ?? "Inspector",
              signerName: sig.signerName,
              dataUrl: sig.dataUrl,
            },
          });
        }
      },
      { timeout: 30_000, maxWait: 10_000 },
    );
  } catch (err) {
    console.error("Inspection sync failed", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sincronizarea a eșuat" },
      { status: 500 },
    );
  }

  // Notify each responsible person that their checklist item failed the audit.
  // Never let a notification failure fail the sync — the inspection is already
  // safely stored, and losing it to a mail hiccup would be indefensible.
  let notified = 0;
  for (const n of pendingNotifications) {
    try {
      const sent = await notifyAuditFailure({
        orgId: user.orgId,
        assigneeId: n.assigneeId,
        actorId: inspector.id,
        actionId: n.actionId,
        inspectionId: draft.id,
        questionText: n.questionText,
        templateTitle: version.template.title,
        siteName: draft.siteName ?? "",
        priority: n.priority,
        dueDate: n.dueDate,
      });
      if (sent) notified += 1;
    } catch (err) {
      console.error("Notification dispatch failed", err);
    }
  }

  return NextResponse.json(
    { id: draft.id, status: "synced", notified },
    { status: 201 },
  );
}
