import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isResponse, requireApiUser } from "@/lib/api-auth";
import { notify } from "@/lib/notify";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 100), 500);
  const mine = searchParams.get("mine") === "1";
  const status = searchParams.get("status");
  const open = searchParams.get("open") === "1";

  const actions = await prisma.action.findMany({
    where: {
      orgId: user.orgId,
      ...(mine ? { assigneeId: user.id } : {}),
      ...(status ? { status } : {}),
      ...(open ? { status: { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] } } : {}),
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    take: limit,
    select: {
      id: true,
      title: true,
      description: true,
      priority: true,
      status: true,
      siteName: true,
      assigneeName: true,
      assigneeId: true,
      createdByName: true,
      questionText: true,
      inspectionId: true,
      dueDate: true,
      createdAt: true,
      completedAt: true,
      closedAt: true,
    },
  });

  return NextResponse.json(
    actions.map((a) => ({
      ...a,
      dueDate: a.dueDate?.toISOString() ?? null,
      createdAt: a.createdAt.toISOString(),
      completedAt: a.completedAt?.toISOString() ?? null,
      closedAt: a.closedAt?.toISOString() ?? null,
    })),
  );
}

/** Ad-hoc action creation — a hazard spotted outside any inspection (PRD CA-7). */
export async function POST(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const data = await req.json();

  if (!data?.title?.trim()) {
    return NextResponse.json({ error: "Titlul este obligatoriu" }, { status: 400 });
  }

  const assignee = data.assigneeId
    ? await prisma.user.findFirst({ where: { id: data.assigneeId, orgId: user.orgId } })
    : null;

  const action = await prisma.action.create({
    data: {
      orgId: user.orgId,
      title: data.title.trim(),
      description: data.description ?? "",
      priority: data.priority ?? "MEDIUM",
      status: "OPEN",
      siteName: data.siteName ?? "",
      assigneeId: assignee?.id ?? null,
      assigneeName: assignee?.name ?? "",
      createdById: user.id,
      createdByName: user.name,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
    },
  });

  for (const dataUrl of (data.photos ?? []) as string[]) {
    await prisma.media.create({ data: { actionId: action.id, kind: "photo", dataUrl } });
  }

  await notify({
    orgId: user.orgId,
    userId: assignee?.id,
    actorId: user.id,
    type: "ACTION_ASSIGNED",
    severity: action.priority === "CRITICAL" ? "critical" : "info",
    title: `Ți-a fost alocată acțiunea „${action.title}”`,
    body:
      `${user.name} a ridicat această acțiune corectivă` +
      `${action.siteName ? ` la ${action.siteName}` : ""}.` +
      (action.dueDate
        ? ` Termen: ${action.dueDate.toLocaleDateString("ro-RO")}.`
        : ""),
    actionId: action.id,
    siteName: action.siteName,
  });

  return NextResponse.json(action, { status: 201 });
}
