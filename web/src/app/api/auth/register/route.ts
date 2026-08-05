import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSession,
  hashPassword,
  normalizeUsername,
  validatePassword,
  validateUsername,
} from "@/lib/auth";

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

/**
 * Self-service account creation.
 *
 * New accounts always get the USER role — self-registration must never be able
 * to mint an admin. Elevating a role is an ADMIN-only operation (/api/users).
 *
 * NOTE: this endpoint lets anyone who can reach the app join the organisation.
 * That is right for a demo and wrong for a real HSEQ deployment, where accounts
 * should be created by an admin or gated behind an email-domain allowlist or an
 * invite token. See README before shipping this to a customer.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim();
  const username = normalizeUsername(String(body?.username ?? ""));
  const password = String(body?.password ?? "");
  const email = String(body?.email ?? "").trim().toLowerCase();

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Numele complet are minim 2 caractere", field: "name" },
      { status: 400 },
    );
  }
  const usernameProblem = validateUsername(username);
  if (usernameProblem) {
    return NextResponse.json(
      { error: usernameProblem.message, field: usernameProblem.field },
      { status: 400 },
    );
  }
  const passwordProblem = validatePassword(password);
  if (passwordProblem) {
    return NextResponse.json(
      { error: passwordProblem.message, field: passwordProblem.field },
      { status: 400 },
    );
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
        field: clash.username === username ? "username" : "email",
      },
      { status: 409 },
    );
  }

  // Single-tenant demo: everyone joins the one organisation. Multi-tenant signup
  // would create an Org here instead.
  const org = await prisma.org.findFirst({ orderBy: { createdAt: "asc" } });
  if (!org) {
    return NextResponse.json(
      { error: "Nicio organizație configurată. Rulează `npm run db:seed`." },
      { status: 500 },
    );
  }

  const count = await prisma.user.count();
  const user = await prisma.user.create({
    data: {
      orgId: org.id,
      name,
      email: finalEmail,
      username,
      passwordHash: await hashPassword(password),
      role: "USER",
      avatarColor: AVATAR_COLORS[count % AVATAR_COLORS.length],
    },
  });

  const { token, expiresAt } = await createSession(
    user.id,
    req.headers.get("user-agent") ?? "",
  );

  const res = NextResponse.json(
    { id: user.id, name: user.name, role: user.role },
    { status: 201 },
  );
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return res;
}
