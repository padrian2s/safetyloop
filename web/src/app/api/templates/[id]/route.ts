import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forbidden, isResponse, requireApiUser } from "@/lib/api-auth";
import { can, type TemplateBody } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { id } = await params;

  const template = await prisma.template.findFirst({
    where: { id, orgId: user.orgId },
    include: { versions: { orderBy: { version: "desc" } } },
  });
  if (!template) return NextResponse.json({ error: "Șablonul nu a fost găsit" }, { status: 404 });

  const latest = template.versions[0];
  return NextResponse.json({
    id: template.id,
    title: template.title,
    description: template.description,
    category: template.category,
    icon: template.icon,
    archived: template.archived,
    version: latest?.version ?? 0,
    versionId: latest?.id ?? null,
    body: latest ? (JSON.parse(latest.bodyJson) as TemplateBody) : null,
    history: template.versions.map((v) => ({
      id: v.id,
      version: v.version,
      changeNote: v.changeNote,
      createdAt: v.createdAt.toISOString(),
    })),
  });
}

/**
 * Saving a template body always creates a NEW version. Submitted inspections
 * stay bound to the version they were captured against, so history can never be
 * rewritten by an edit (PRD §5, TB-7).
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!can.manageTemplates(user.role))
    return forbidden("Doar administratorii și experții pot modifica șabloane");
  const { id } = await params;
  const data = await req.json();

  const template = await prisma.template.findFirst({
    where: { id, orgId: user.orgId },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });
  if (!template) return NextResponse.json({ error: "Șablonul nu a fost găsit" }, { status: 404 });

  await prisma.template.update({
    where: { id },
    data: {
      title: data.title?.trim() || template.title,
      description: data.description ?? template.description,
      category: data.category ?? template.category,
      icon: data.icon ?? template.icon,
      archived: data.archived ?? template.archived,
    },
  });

  let versionId = template.versions[0]?.id ?? null;

  if (data.body) {
    const previous = template.versions[0];
    const nextBody = JSON.stringify(data.body as TemplateBody);

    // Only cut a version when the body actually changed — avoids version noise
    // from someone opening the builder and closing it again.
    if (!previous || previous.bodyJson !== nextBody) {
      const created = await prisma.templateVersion.create({
        data: {
          templateId: id,
          version: (previous?.version ?? 0) + 1,
          bodyJson: nextBody,
          changeNote: data.changeNote?.trim() || `Edited by ${user.name}`,
        },
      });
      versionId = created.id;
    }
  }

  return NextResponse.json({ id, versionId });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!can.manageTemplates(user.role))
    return forbidden("Doar administratorii și experții pot arhiva șabloane");
  const { id } = await params;

  const template = await prisma.template.findFirst({ where: { id, orgId: user.orgId } });
  if (!template) return NextResponse.json({ error: "Șablonul nu a fost găsit" }, { status: 404 });

  // Archive rather than delete — historical inspections must keep resolving.
  await prisma.template.update({ where: { id }, data: { archived: true } });
  return NextResponse.json({ id, archived: true });
}
