import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { forbidden, isResponse, requireApiUser } from "@/lib/api-auth";
import {
  hashPassword,
  normalizeUsername,
  validatePassword,
  validateUsername,
} from "@/lib/auth";
import { ROLES, can, type Role } from "@/lib/types";

export const dynamic = "force-dynamic";

const AVATAR_COLORS = [
  "#0f766e",
  "#b45309",
  "#1d4ed8",
  "#7c3aed",
  "#be123c",
  "#0369a1",
  "#15803d",
  "#c2410c",
];

export async function GET() {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!can.manageUsers(user.role)) return forbidden();

  const users = await prisma.user.findMany({
    where: { orgId: user.orgId },
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      role: true,
      active: true,
      avatarColor: true,
      mustChangePassword: true,
      lastLoginAt: true,
      createdAt: true,
      _count: { select: { assignedActions: true, inspections: true } },
    },
  });

  return NextResponse.json(
    users.map((u) => ({
      ...u,
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
      actionCount: u._count.assignedActions,
      inspectionCount: u._count.inspections,
    })),
  );
}

/** Admin-created account. The new user must change the password on first use. */
export async function POST(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;
  if (!can.manageUsers(user.role)) return forbidden();

  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim();
  const username = normalizeUsername(String(body?.username ?? ""));
  const password = String(body?.password ?? "");
  const email = String(body?.email ?? "").trim().toLowerCase();
  const role = String(body?.role ?? "USER") as Role;

  if (name.length < 2) {
    return NextResponse.json({ error: "Numele complet este obligatoriu" }, { status: 400 });
  }
  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: "Rol necunoscut" }, { status: 400 });
  }
  const usernameProblem = validateUsername(username);
  if (usernameProblem) {
    return NextResponse.json({ error: usernameProblem.message }, { status: 400 });
  }
  const passwordProblem = validatePassword(password);
  if (passwordProblem) {
    return NextResponse.json({ error: passwordProblem.message }, { status: 400 });
  }

  const finalEmail = email || `${username}@local`;
  const clash = await prisma.user.findFirst({
    where: { OR: [{ username }, { email: finalEmail }] },
    select: { username: true },
  });
  if (clash) {
    return NextResponse.json(
      {
        error:
          clash.username === username
            ? "Numele de utilizator este deja folosit"
            : "Adresa de e-mail este deja folosită",
      },
      { status: 409 },
    );
  }

  const count = await prisma.user.count();
  const created = await prisma.user.create({
    data: {
      orgId: user.orgId,
      name,
      email: finalEmail,
      username,
      passwordHash: await hashPassword(password),
      role,
      avatarColor: AVATAR_COLORS[count % AVATAR_COLORS.length],
      mustChangePassword: true,
    },
    select: { id: true, name: true, username: true, role: true },
  });

  return NextResponse.json(created, { status: 201 });
}
