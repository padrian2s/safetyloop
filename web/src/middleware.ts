import { NextRequest, NextResponse } from "next/server";

/**
 * Cheap gate: bounce anonymous visitors to /login before a protected page even
 * renders. It only checks that a session cookie exists — middleware runs on the
 * edge runtime where Prisma is unavailable, so it cannot validate the token.
 *
 * That is fine, because it is not the security boundary. Every API route calls
 * `requireApiUser` and every server page calls `requireUser`, both of which look
 * the session up in the database. This is purely to avoid showing an empty shell
 * to someone who is signed out.
 */
const PUBLIC_PATHS = ["/login", "/offline"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isPublic = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  const hasSession = Boolean(req.cookies.get("sl_session")?.value);

  if (!hasSession && !isPublic) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    // Send them back where they were headed once they are signed in.
    url.searchParams.set("next", pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }

  // Deliberately NOT redirecting away from /login when a cookie is present.
  // Middleware cannot tell a valid session from an expired, revoked or
  // server-restarted one, and bouncing on cookie presence alone locks anyone
  // holding a stale cookie out of the login screen entirely. The login page
  // does that redirect itself, where the session can actually be verified.
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Everything except:
     *  - /api      (routes enforce auth themselves and must return 401, not a
     *               redirect, so the offline sync queue can tell them apart)
     *  - _next/*   build output
     *  - static assets and the service worker
     */
    "/((?!api|_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icon.svg|icon-maskable.svg).*)",
  ],
};
