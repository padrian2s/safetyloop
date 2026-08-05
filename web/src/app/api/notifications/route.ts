import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isResponse, requireApiUser } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit") ?? 50), 200);
  const unreadOnly = searchParams.get("unread") === "1";

  const [rows, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id, ...(unreadOnly ? { readAt: null } : {}) },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        severity: true,
        actionId: true,
        inspectionId: true,
        questionText: true,
        siteName: true,
        readAt: true,
        createdAt: true,
        channels: true,
      },
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  return NextResponse.json({
    unread,
    items: rows.map((n) => ({
      ...n,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    })),
  });
}

/** Mark notifications read. Pass `{ ids: [...] }` or `{ all: true }`. */
export async function PATCH(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  const data = await req.json().catch(() => ({}));

  if (data?.all) {
    const res = await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ updated: res.count });
  }

  const ids = Array.isArray(data?.ids) ? (data.ids as string[]) : [];
  if (!ids.length) {
    return NextResponse.json(
      { error: "Trimite `ids` sau `all: true`" },
      { status: 400 },
    );
  }

  // Scoped by userId so one user can never mark another's notifications read.
  const res = await prisma.notification.updateMany({
    where: { id: { in: ids }, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ updated: res.count });
}
