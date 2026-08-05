import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forbidden, isResponse, requireApiUser } from "@/lib/api-auth";
import { destroyAllSessions, hashPassword, validatePassword } from "@/lib/auth";
import { ROLES, can, type Role } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const actor = await requireApiUser();
  if (isResponse(actor)) return actor;
  if (!can.manageUsers(actor.role)) return forbidden();

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const target = await prisma.user.findFirst({
    where: { id, orgId: actor.orgId },
  });
  if (!target) {
    return NextResponse.json({ error: "Utilizatorul nu a fost găsit" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    updates.name = body.name.trim();
  }

  if (typeof body.role === "string" && body.role !== target.role) {
    if (!ROLES.includes(body.role as Role)) {
      return NextResponse.json({ error: "Rol necunoscut" }, { status: 400 });
    }
    // Guard against locking the organisation out of its own admin panel.
    if (target.role === "ADMIN" && body.role !== "ADMIN") {
      const admins = await prisma.user.count({
        where: { orgId: actor.orgId, role: "ADMIN", active: true },
      });
      if (admins <= 1) {
        return NextResponse.json(
          { error: "Nu poți retrograda ultimul administrator" },
          { status: 400 },
        );
      }
    }
    updates.role = body.role;
  }

  if (typeof body.active === "boolean" && body.active !== target.active) {
    if (!body.active) {
      if (target.id === actor.id) {
        return NextResponse.json(
          { error: "Nu îți poți dezactiva propriul cont" },
          { status: 400 },
        );
      }
      if (target.role === "ADMIN") {
        const admins = await prisma.user.count({
          where: { orgId: actor.orgId, role: "ADMIN", active: true },
        });
        if (admins <= 1) {
          return NextResponse.json(
            { error: "Nu poți dezactiva ultimul administrator" },
            { status: 400 },
          );
        }
      }
      // Deactivation has to bite immediately, not at token expiry.
      await destroyAllSessions(target.id);
    }
    updates.active = body.active;
  }

  if (typeof body.newPassword === "string" && body.newPassword.length > 0) {
    const problem = validatePassword(body.newPassword);
    if (problem) {
      return NextResponse.json({ error: problem.message }, { status: 400 });
    }
    updates.passwordHash = await hashPassword(body.newPassword);
    updates.mustChangePassword = true;
    // An admin-set password invalidates the user's existing sessions.
    await destroyAllSessions(target.id);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nimic de modificat" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: updates,
    select: { id: true, name: true, username: true, role: true, active: true },
  });

  return NextResponse.json(updated);
}
