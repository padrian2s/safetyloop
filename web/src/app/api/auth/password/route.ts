import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { isResponse, requireApiUser } from "@/lib/api-auth";
import {
  SESSION_COOKIE,
  destroyAllSessions,
  createSession,
  hashPassword,
  validatePassword,
  verifyPassword,
} from "@/lib/auth";
import { SESSION_DAYS } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Change your own password. Requires the current one — cookie theft alone must
 *  not be enough to lock the real owner out. */
export async function POST(req: NextRequest) {
  const user = await requireApiUser();
  if (isResponse(user)) return user;

  const { currentPassword, newPassword } = await req.json().catch(() => ({}));

  const problem = validatePassword(String(newPassword ?? ""));
  if (problem) {
    return NextResponse.json({ error: problem.message }, { status: 400 });
  }

  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!record) {
    return NextResponse.json({ error: "Cont inexistent" }, { status: 404 });
  }

  const ok = await verifyPassword(String(currentPassword ?? ""), record.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Parola curentă este greșită" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(String(newPassword)),
      mustChangePassword: false,
    },
  });

  // Changing a password invalidates every other session, then re-issues one for
  // this device so the user is not signed out of the tab they are looking at.
  await destroyAllSessions(user.id);
  const { token, expiresAt } = await createSession(
    user.id,
    req.headers.get("user-agent") ?? "",
  );

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });

  return NextResponse.json({ ok: true });
}
