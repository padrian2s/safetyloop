import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forbidden, isResponse, requireApiUser } from "@/lib/api-auth";
import { notify } from "@/lib/notify";
import {
  ACTION_PRIORITY_LABEL,
  ACTION_STATUS_FLOW,
  ACTION_STATUS_LABEL,
  can,
  type ActionPriority,
  type ActionStatus,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await params;

  const action = await prisma.action.findFirst({
    where: { id, orgId: user.orgId },
    include: {
      media: true,
      comments: { orderBy: { createdAt: "asc" } },
      inspection: { select: { id: true, templateTitle: true, submittedAt: true } },
    },
  });

  if (!action) return NextResponse.json({ error: "Acțiunea nu a fost găsită" }, { status: 404 });
  return NextResponse.json(action);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await params;
  const data = await req.json();

  const action = await prisma.action.findFirst({ where: { id, orgId: user.orgId } });
  if (!action) return NextResponse.json({ error: "Acțiunea nu a fost găsită" }, { status: 404 });

  const updates: Record<string, unknown> = {};
  const events: string[] = [];

  if (data.status && data.status !== action.status) {
    const next = data.status as ActionStatus;
    const allowed = ACTION_STATUS_FLOW[action.status as ActionStatus] ?? [];
    if (!allowed.includes(next)) {
      return NextResponse.json(
        {
          error: `O acțiune nu poate trece direct din „${ACTION_STATUS_LABEL[action.status as ActionStatus]}” în „${ACTION_STATUS_LABEL[next]}”`,
        },
        { status: 400 },
      );
    }

    // Sign-off is a supervisory act: a plain user can fix and complete their own
    // work, but cannot be the one who declares it closed.
    if ((next === "VERIFIED" || next === "REJECTED") && !can.verifyActions(user.role)) {
      return forbidden(
        "Doar administratorii și experții pot verifica sau respinge o acțiune",
      );
    }

    // Verification must be done by someone other than the assignee (PRD CA-6).
    if (next === "VERIFIED" && action.assigneeId === user.id) {
      return NextResponse.json(
        {
          error:
            "Acțiunea trebuie verificată de altcineva decât responsabilul ei",
        },
        { status: 400 },
      );
    }

    // Closure requires evidence: a note or at least one photo (PRD CA-5).
    if (next === "COMPLETED") {
      const note = (data.closureNote ?? action.closureNote ?? "").trim();
      const mediaCount = await prisma.media.count({ where: { actionId: id } });
      const incomingPhotos = (data.photos ?? []).length;
      if (!note && mediaCount + incomingPhotos === 0) {
        return NextResponse.json(
          {
            error:
              "Adaugă o notă de închidere sau o fotografie ca dovadă înainte de finalizare",
          },
          { status: 400 },
        );
      }
    }

    updates.status = next;
    updates.completedAt = next === "COMPLETED" ? new Date() : action.completedAt;
    updates.closedAt = next === "VERIFIED" ? new Date() : null;
    if (next === "IN_PROGRESS" || next === "OPEN") updates.completedAt = null;
    events.push(`a schimbat starea în „${ACTION_STATUS_LABEL[next]}”`);
  }

  if (data.closureNote !== undefined) updates.closureNote = data.closureNote;
  if (data.priority && data.priority !== action.priority) {
    updates.priority = data.priority;
    events.push(
      `a setat prioritatea pe „${ACTION_PRIORITY_LABEL[data.priority as ActionPriority] ?? data.priority}”`,
    );
  }
  if (data.dueDate !== undefined) {
    updates.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    events.push("a modificat termenul limită");
  }
  let reassignedTo: string | null = null;
  if (data.assigneeId !== undefined) {
    const assignee = data.assigneeId
      ? await prisma.user.findFirst({
          where: { id: data.assigneeId, orgId: user.orgId },
        })
      : null;
    updates.assigneeId = assignee?.id ?? null;
    updates.assigneeName = assignee?.name ?? "";
    reassignedTo = assignee?.id ?? null;
    events.push(
      assignee
        ? `a realocat acțiunea către ${assignee.name}`
        : "a eliminat responsabilul acțiunii",
    );
  }

  const updated = await prisma.action.update({ where: { id }, data: updates });

  for (const dataUrl of (data.photos ?? []) as string[]) {
    await prisma.media.create({ data: { actionId: id, kind: "photo", dataUrl } });
  }

  for (const event of events) {
    await prisma.actionComment.create({
      data: {
        actionId: id,
        authorId: user.id,
        authorName: user.name,
        body: event,
        kind: "status",
      },
    });
  }

  // ---- notifications ------------------------------------------------------
  // Each of these tells someone that the ball is now in their court.
  const ctx = {
    orgId: user.orgId,
    actorId: user.id,
    actionId: id,
    inspectionId: action.inspectionId,
    questionText: action.questionText,
    siteName: action.siteName,
  };

  // Reassignment: the new owner inherits the responsibility, so they get the
  // same "this failed and it's yours now" message.
  if (reassignedTo && reassignedTo !== action.assigneeId) {
    await notify({
      ...ctx,
      userId: reassignedTo,
      type: "ACTION_REASSIGNED",
      severity: updated.priority === "CRITICAL" ? "critical" : "warning",
      title: `Ți-a fost alocată acțiunea „${updated.title}”`,
      body:
        `${user.name} ți-a realocat această acțiune corectivă` +
        `${action.siteName ? ` (${action.siteName})` : ""}.` +
        (updated.dueDate
          ? ` Termen: ${updated.dueDate.toLocaleDateString("ro-RO")}.`
          : ""),
    });
  }

  if (updates.status === "REJECTED") {
    await notify({
      ...ctx,
      userId: updated.assigneeId,
      type: "ACTION_REJECTED",
      severity: "warning",
      title: `Remedierea a fost respinsă: „${updated.title}”`,
      body: `${user.name} a respins închiderea. Acțiunea revine la tine pentru remediere.`,
    });
  }

  if (updates.status === "COMPLETED") {
    // Whoever raised it needs to verify — they are the one blocking closure.
    await notify({
      ...ctx,
      userId: action.createdById,
      type: "ACTION_ASSIGNED",
      severity: "info",
      title: `De verificat: „${updated.title}”`,
      body: `${user.name} a marcat acțiunea ca finalizată. Verific-o pentru a o închide.`,
    });
  }

  if (updates.status === "VERIFIED") {
    await notify({
      ...ctx,
      userId: action.assigneeId,
      type: "ACTION_VERIFIED",
      severity: "info",
      title: `Acțiune închisă: „${updated.title}”`,
      body: `${user.name} a verificat remedierea și a închis acțiunea.`,
    });
  }

  return NextResponse.json(updated);
}
