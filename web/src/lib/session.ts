import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { SESSION_COOKIE } from "./auth";
import { can } from "./types";

export { SESSION_COOKIE };

export interface SessionUser {
  id: string;
  orgId: string;
  name: string;
  email: string;
  username: string;
  role: string;
  avatarColor: string;
  mustChangePassword: boolean;
  org: { id: string; name: string; logoText: string; primaryColor: string };
}

/**
 * Resolve the signed-in user, or null.
 *
 * The session is looked up in the database on every request rather than trusted
 * from a signed cookie. That costs a query, but it means deactivating a user or
 * revoking a session takes effect immediately instead of whenever their token
 * would have expired.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: { include: { org: true } } },
  });

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.session.deleteMany({ where: { token } }).catch(() => undefined);
    return null;
  }
  if (!session.user.active) return null;

  const u = session.user;
  return {
    id: u.id,
    orgId: u.orgId,
    name: u.name,
    email: u.email,
    username: u.username,
    role: u.role,
    avatarColor: u.avatarColor,
    mustChangePassword: u.mustChangePassword,
    org: {
      id: u.org.id,
      name: u.org.name,
      logoText: u.org.logoText,
      primaryColor: u.org.primaryColor,
    },
  };
}

/** For pages: send anonymous visitors to the login screen. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** For pages: 403-equivalent redirect when the role is insufficient. */
export async function requireRole(
  check: (role: string) => boolean,
): Promise<SessionUser> {
  const user = await requireUser();
  if (!check(user.role)) redirect("/interzis");
  return user;
}

/**
 * For API routes. Returns the user or null; callers must translate null into a
 * 401 themselves so the response shape stays theirs.
 */
export async function getApiUser(): Promise<SessionUser | null> {
  return getSessionUser();
}

export { can };

/**
 * Back-compat shim for routes written before auth existed. Kept so every call
 * site funnels through one place; it now throws instead of silently falling back
 * to "the first user in the database", which would have been an auth bypass.
 */
export async function getCurrentUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}
