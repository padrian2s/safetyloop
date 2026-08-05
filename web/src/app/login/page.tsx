import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export const metadata = { title: "Autentificare — SafetyLoop" };

/**
 * Server component so the "you are already signed in" redirect is based on a
 * verified session, not on the mere presence of a cookie. A stale cookie must
 * still land you on the login form — otherwise an expired session traps you in a
 * redirect loop with no way to sign in again.
 */
export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
