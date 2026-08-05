import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./session";

/**
 * API-route auth. Every route calls `requireApiUser` and returns the response
 * verbatim when it is not a user — role checks in the UI only hide controls, so
 * the server has to be the thing that actually refuses.
 */
export async function requireApiUser(): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Nu ești autentificat" },
      { status: 401 },
    );
  }
  return user;
}

export function isResponse(value: unknown): value is NextResponse {
  return value instanceof NextResponse;
}

export function forbidden(message = "Nu ai dreptul să faci această acțiune") {
  return NextResponse.json({ error: message }, { status: 403 });
}
