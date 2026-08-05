import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSession,
  normalizeUsername,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Same message for "no such user" and "wrong password" — never confirm which. */
const BAD_CREDENTIALS = "Nume de utilizator sau parolă greșită";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json().catch(() => ({}));

  if (typeof username !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: BAD_CREDENTIALS }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { username: normalizeUsername(username) },
  });

  // Hash even when the user does not exist, so response time does not leak
  // whether the account is real.
  const stored =
    user?.passwordHash ??
    "scrypt$0000000000000000000000000000000000000000000000000000000000000000$00";
  const ok = await verifyPassword(password, stored);

  if (!user || !ok) {
    return NextResponse.json({ error: BAD_CREDENTIALS }, { status: 401 });
  }
  if (!user.active) {
    return NextResponse.json(
      { error: "Contul este dezactivat. Contactează un administrator." },
      { status: 403 },
    );
  }

  const { token, expiresAt } = await createSession(
    user.id,
    req.headers.get("user-agent") ?? "",
  );
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const res = NextResponse.json({
    id: user.id,
    name: user.name,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  });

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
