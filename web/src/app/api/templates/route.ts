import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forbidden, isResponse, requireApiUser } from "@/lib/api-auth";
import { can, type TemplateBody } from "@/lib/types";

export const dynamic = "force-dynamic";

const EMPTY_BODY: TemplateBody = {
  sections: [
    {
      id: "s1",
      title: "Section 1",
      questions: [
        {
          id: "q1",
          text: "First question",
          type: "yesno",
          required: true,
          allowNotes: true,
          allowPhotos: true,
          autoAction: true,
          autoActionPriority: "MEDIUM",
          options: [
            { id: "yes", label: "Yes", score: 1, color: "green" },
            { id: "no", label: "No", score: 0, isFailure: true, color: "red" },
            { id: "na", label: "N/A", isNA: true, color: "slate" },
          ],
        },
      ],
    },
  ],
  scoring: { enabled: true, passThreshold: 80 },
  signatures: [{ id: "sig1", role: "Inspector", required: true }],
};

export async function GET() {
  const user = await requireApiUser();
  if (isResponse(user)) return user;

  const templates = await prisma.template.findMany({
    where: { orgId: user.orgId },
    orderBy: [{ archived: "asc" }, { title: "asc" }],
    include: {
      versions: { orderBy: { version: "desc" }, take: 1 },
      _count: { select: { versions: true } },
    },
  });

  return NextResponse.json(
    templates.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      icon: t.icon,
      archived: t.archived,
      version: t.versions[0]?.version ?? 0,
      versionCount: t._count.versions,
      updatedAt: t.updatedAt.toISOString(),
    })),
  );
}

export async function POST(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!can.manageTemplates(user.role))
    return forbidden("Doar administratorii și experții pot crea șabloane");
  const data = await req.json().catch(() => ({}));

  const source = data?.cloneFrom
    ? await prisma.template.findFirst({
        where: { id: data.cloneFrom, orgId: user.orgId },
        include: { versions: { orderBy: { version: "desc" }, take: 1 } },
      })
    : null;

  const template = await prisma.template.create({
    data: {
      orgId: user.orgId,
      title: data?.title?.trim() || (source ? `${source.title} (copy)` : "Untitled template"),
      description: data?.description ?? source?.description ?? "",
      category: data?.category ?? source?.category ?? "General",
      icon: data?.icon ?? source?.icon ?? "clipboard-check",
    },
  });

  await prisma.templateVersion.create({
    data: {
      templateId: template.id,
      version: 1,
      bodyJson: source?.versions[0]?.bodyJson ?? JSON.stringify(EMPTY_BODY),
      changeNote: source ? `Cloned from ${source.title}` : "Initial version",
    },
  });

  return NextResponse.json(template, { status: 201 });
}
