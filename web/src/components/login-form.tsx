"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, ShieldCheck, UserPlus } from "lucide-react";
import { Button, Card, Field, Spinner, inputClass } from "@/components/ui";
import { ROLE_DESCRIPTION } from "@/lib/types";

/** Credentials seeded by `npm run db:seed`, offered as one-tap logins. */
const DEMO = [
  { username: "admin", password: "admin", role: "ADMIN" as const },
  { username: "expert", password: "expert", role: "EXPERT" as const },
  { username: "user", password: "user", role: "USER" as const },
];

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e?: React.FormEvent, override?: { username: string; password: string }) {
    e?.preventDefault();
    setBusy(true);
    setError(null);

    const isRegister = mode === "register" && !override;
    const url = isRegister ? "/api/auth/register" : "/api/auth/login";
    const payload = isRegister
      ? { name, username, password, email }
      : (override ?? { username, password });

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Autentificare eșuată");
      // Full navigation so server components pick up the new session cookie.
      window.location.href = next;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Autentificare eșuată");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-700 text-xl font-bold text-white">
            SL
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">SafetyLoop</h1>
          <p className="muted mt-1 text-sm">
            Inspecții, audituri și acțiuni corective
          </p>
        </div>

        <Card className="p-5">
          <div className="mb-4 flex gap-1 rounded-xl bg-[var(--surface-2)] p-1">
            {(
              [
                ["login", "Autentificare"],
                ["register", "Cont nou"],
              ] as ["login" | "register", string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setError(null);
                }}
                className={`min-h-[40px] flex-1 rounded-lg text-sm font-medium transition-colors ${
                  mode === key
                    ? "bg-[var(--surface)] shadow-sm"
                    : "muted hover:bg-[var(--surface)]/60"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3">
            {mode === "register" && (
              <Field label="Nume complet" required>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="ex. Ion Popescu"
                  className={inputClass}
                />
              </Field>
            )}

            <Field label="Nume de utilizator" required>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="ex. admin"
                className={inputClass}
              />
            </Field>

            <Field label="Parolă" required>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className={inputClass}
              />
            </Field>

            {mode === "register" && (
              <Field label="E-mail" hint="Opțional — se completează automat dacă îl lași gol.">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className={inputClass}
                />
              </Field>
            )}

            {error && (
              <p role="alert" className="text-sm font-medium text-rose-600">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" block disabled={busy}>
              {busy ? <Spinner /> : mode === "login" ? <LogIn size={18} /> : <UserPlus size={18} />}
              {mode === "login" ? "Intră în cont" : "Creează contul"}
            </Button>

            {mode === "register" && (
              <p className="muted text-xs">
                Conturile create astfel primesc rolul <strong>Utilizator</strong>.
                Rolurile se schimbă doar de către un administrator.
              </p>
            )}
          </form>
        </Card>

        {mode === "login" && (
          <div className="mt-5">
            <p className="muted mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
              <ShieldCheck size={13} aria-hidden /> Conturi demo
            </p>
            <div className="space-y-2">
              {DEMO.map((d) => (
                <button
                  key={d.username}
                  type="button"
                  disabled={busy}
                  onClick={() => submit(undefined, d)}
                  className="tap flex w-full items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-left hover:bg-[var(--surface-2)] disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1 py-2">
                    <span className="block text-sm font-medium">
                      {d.username} / {d.password}
                    </span>
                    <span className="muted block text-xs">
                      {ROLE_DESCRIPTION[d.role]}
                    </span>
                  </span>
                  <LogIn size={16} className="muted shrink-0" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
