"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, Plus, ShieldCheck, UserX, X } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  ResultCount,
  SearchInput,
  Spinner,
  inputClass,
} from "@/components/ui";
import { ROLES, ROLE_DESCRIPTION, roleLabel, type Role } from "@/lib/types";
import { formatDateTime, matchesQuery, relativeTime } from "@/lib/utils";

interface UserRow {
  id: string;
  name: string;
  email: string;
  username: string;
  role: string;
  active: boolean;
  avatarColor: string;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  actionCount: number;
  inspectionCount: number;
}

export default function UsersAdminPage() {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Eroare la încărcare");
      setUsers(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eroare la încărcare");
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function patch(id: string, body: Record<string, unknown>, okMessage: string) {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Modificarea a eșuat");
      setNotice(okMessage);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Modificarea a eșuat");
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(
    () =>
      (users ?? []).filter((u) =>
        matchesQuery(query, u.name, u.username, u.email, roleLabel(u.role)),
      ),
    [users, query],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conturi</h1>
          <p className="muted text-sm">
            Creează conturi, schimbă roluri, resetează parole și dezactivează
            accesul.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreating(true)}>
          <Plus size={16} /> Cont nou
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Caută după nume, utilizator, rol…"
          label="Caută conturi"
          className="w-full max-w-md"
        />
        {(users ?? []).length > 0 && (
          <ResultCount
            shown={filtered.length}
            total={(users ?? []).length}
            noun="cont"
            nounPlural="conturi"
          />
        )}
      </div>

      {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
      {notice && <p className="text-sm font-medium text-emerald-600">{notice}</p>}

      {users === null ? (
        <Card className="flex items-center gap-2 p-5 text-sm">
          <Spinner /> Se încarcă…
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState title="Niciun cont găsit" />
      ) : (
        <ul className="space-y-2">
          {filtered.map((u) => (
            <li key={u.id}>
              <Card className={`p-4 ${u.active ? "" : "opacity-60"}`}>
                {/* Stacked on phones — the controls row needs its own line or it
                    crushes the name and email into unreadable slivers. */}
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <Avatar name={u.name} color={u.avatarColor} size={40} />

                    <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{u.name}</p>
                      <Badge tone={u.role === "ADMIN" ? "violet" : u.role === "EXPERT" ? "blue" : "slate"}>
                        {roleLabel(u.role)}
                      </Badge>
                      {!u.active && <Badge tone="red">Dezactivat</Badge>}
                      {u.mustChangePassword && (
                        <Badge tone="amber">Trebuie să schimbe parola</Badge>
                      )}
                    </div>
                    <p className="muted mt-0.5 text-sm">
                      {u.username} · {u.email}
                    </p>
                    <p className="muted mt-1 text-xs">
                      {u.inspectionCount} inspecții · {u.actionCount} acțiuni ·{" "}
                      {u.lastLoginAt
                        ? `ultima autentificare ${relativeTime(u.lastLoginAt)}`
                        : "nu s-a autentificat niciodată"}
                      {" · creat "}
                      {formatDateTime(u.createdAt)}
                    </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={u.role}
                      disabled={busyId === u.id}
                      onChange={(e) =>
                        patch(u.id, { role: e.target.value }, `Rol actualizat pentru ${u.name}`)
                      }
                      aria-label={`Rolul lui ${u.name}`}
                      className={`${inputClass} min-h-[44px] flex-1 py-1.5 sm:w-[150px] sm:flex-none`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {roleLabel(r)}
                        </option>
                      ))}
                    </select>

                    <Button
                      size="sm"
                      disabled={busyId === u.id}
                      onClick={() => {
                        const pw = window.prompt(
                          `Parolă nouă pentru ${u.name}:\n\nUtilizatorul va fi deconectat de pe toate dispozitivele și va trebui să o schimbe la prima autentificare.`,
                        );
                        if (pw) patch(u.id, { newPassword: pw }, `Parolă resetată pentru ${u.name}`);
                      }}
                      aria-label={`Resetează parola lui ${u.name}`}
                    >
                      <KeyRound size={15} />
                    </Button>

                    <Button
                      size="sm"
                      variant={u.active ? "danger" : "success"}
                      disabled={busyId === u.id}
                      onClick={() =>
                        patch(
                          u.id,
                          { active: !u.active },
                          u.active ? `${u.name} a fost dezactivat` : `${u.name} a fost reactivat`,
                        )
                      }
                      aria-label={u.active ? `Dezactivează ${u.name}` : `Reactivează ${u.name}`}
                    >
                      {u.active ? <UserX size={15} /> : <ShieldCheck size={15} />}
                    </Button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <NewUserSheet
          onClose={() => setCreating(false)}
          onCreated={(msg) => {
            setCreating(false);
            setNotice(msg);
            void load();
          }}
        />
      )}
    </div>
  );
}

function NewUserSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (message: string) => void;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("USER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password, email, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Crearea a eșuat");
      onCreated(`Contul „${username}” a fost creat`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Crearea a eșuat");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <Card
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-b-none sm:rounded-2xl"
        style={{ paddingBottom: "var(--safe-bottom)" }}
      >
        <div className="sticky top-0 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <h2 className="flex-1 font-semibold">Cont nou</h2>
          <button
            onClick={onClose}
            aria-label="Închide"
            className="tap flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <Field label="Nume complet" required>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. Ion Popescu"
              className={inputClass}
              autoFocus
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nume de utilizator" required>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoCapitalize="none"
                spellCheck={false}
                placeholder="ex. ipopescu"
                className={inputClass}
              />
            </Field>
            <Field label="Parolă inițială" required hint="Va trebui schimbată la prima autentificare.">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="E-mail" hint="Opțional.">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Rol">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className={inputClass}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel(r)}
                </option>
              ))}
            </select>
            <span className="muted mt-1 block text-xs">{ROLE_DESCRIPTION[role]}</span>
          </Field>

          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

          <div className="flex gap-2 pt-1">
            <Button block onClick={onClose}>
              Anulează
            </Button>
            <Button variant="primary" block onClick={save} disabled={busy}>
              {busy ? <Spinner /> : null} Creează contul
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
