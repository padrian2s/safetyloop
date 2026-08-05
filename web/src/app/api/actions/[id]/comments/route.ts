import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isResponse, requireApiUser } from "@/lib/api-auth";
import { notify } from "@/lib/notify";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await params;
  const { body } = await req.json();

  if (!body?.trim()) {
    return NextResponse.json({ error: "Comentariul nu poate fi gol" }, { status: 400 });
  }

  const action = await prisma.action.findFirst({ where: { id, orgId: user.orgId } });
  if (!action) return NextResponse.json({ error: "Acțiunea nu a fost găsită" }, { status: 404 });

  const comment = await prisma.actionComment.create({
    data: {
      actionId: id,
      authorId: user.id,
      authorName: user.name,
      body: body.trim(),
      kind: "comment",
    },
  });

  // Tell the people with a stake in this action — the assignee and whoever
  // raised it. `notify` drops self-notifications.
  for (const userId of [action.assigneeId, action.createdById]) {
    if (!userId || userId === user.id) continue;
    await notify({
      orgId: user.orgId,
      userId,
      actorId: user.id,
      type: "ACTION_COMMENT",
      title: `Comentariu nou la „${action.title}”`,
      body: `${user.name}: ${body.trim().slice(0, 200)}`,
      actionId: id,
      inspectionId: action.inspectionId,
      questionText: action.questionText,
      siteName: action.siteName,
    });
  }

  return NextResponse.json(comment, { status: 201 });
}
