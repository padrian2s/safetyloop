import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isResponse, requireApiUser } from "@/lib/api-auth";
import type { BootstrapPayload, TemplateBody } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Everything the device needs cached to run a full inspection with no network:
 * org branding, the people and sites you can pick, and the latest published
 * version of every template including its full body.
 */
export async function GET() {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const orgId = user.orgId;

  const [users, sites, templates] = await Promise.all([
    prisma.user.findMany({
      where: { orgId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, role: true, avatarColor: true },
    }),
    prisma.site.findMany({
      where: { orgId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true, parentId: true },
    }),
    prisma.template.findMany({
      where: { orgId, archived: false },
      orderBy: { title: "asc" },
      include: {
        versions: {
          where: { published: true },
          orderBy: { version: "desc" },
          take: 1,
        },
      },
    }),
  ]);

  const payload: BootstrapPayload = {
    org: {
      id: user.org.id,
      name: user.org.name,
      logoText: user.org.logoText,
      primaryColor: user.org.primaryColor,
    },
    users,
    sites,
    templates: templates
      .filter((t) => t.versions.length > 0)
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        category: t.category,
        icon: t.icon,
        versionId: t.versions[0].id,
        version: t.versions[0].version,
        body: JSON.parse(t.versions[0].bodyJson) as TemplateBody,
        updatedAt: t.updatedAt.toISOString(),
      })),
    fetchedAt: new Date().toISOString(),
  };

  return NextResponse.json(payload);
}
