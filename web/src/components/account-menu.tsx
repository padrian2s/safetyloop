"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronsUpDown, KeyRound, LogOut, Users } from "lucide-react";
import { useApp } from "./app-providers";
import { Avatar, Button, Card, Field, Spinner, inputClass } from "./ui";
import { can, roleLabel } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AccountMenu({ compact }: { compact?: boolean }) {
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);
  const [changing, setChanging] = useState(false);

  if (!user) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "flex items-center gap-2 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-2)]",
          compact ? "min-h-[40px] px-2" : "tap w-full px-2.5 text-left",
        )}
      >
        <Avatar name={user.name} color={user.avatarColor} size={compact ? 26 : 30} />
        {!compact && (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="muted block truncate text-xs">{roleLabel(user.role)}</span>
          </span>
        )}
        <ChevronsUpDown size={15} className="muted shrink-0" aria-hidden />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div
            role="menu"
            className={cn(
              "absolute z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl",
              compact ? "right-0 top-full mt-2" : "bottom-full left-0 mb-2",
            )}
          >
            <div className="border-b border-[var(--border)] px-2.5 pb-2.5 pt-1.5">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="muted truncate text-xs">
                {user.username} · {roleLabel(user.role)}
              </p>
              <p className="muted truncate text-xs">{user.orgName}</p>
            </div>

            {can.manageUsers(user.role) && (
              <Link
                href="/admin/users"
                onClick={() => setOpen(false)}
                className="tap flex w-full items-center gap-2.5 rounded-lg px-2.5 text-sm hover:bg-[var(--surface-2)]"
              >
                <Users size={16} aria-hidden /> Gestionează conturile
              </Link>
            )}

            <button
              onClick={() => {
                setOpen(false);
                setChanging(true);
              }}
              className="tap flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm hover:bg-[var(--surface-2)]"
            >
              <KeyRound size={16} aria-hidden /> Schimbă parola
            </button>

            <button
              onClick={() => void logout()}
              className="tap flex w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-rose-600 hover:bg-rose-500/10"
            >
              <LogOut size={16} aria-hidden /> Ieși din cont
            </button>
          </div>
        </>
      )}

      {changing && <PasswordDialog onClose={() => setChanging(false)} />}
    </div>
  );
}

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function save() {
    if (next !== confirm) {
      setError("Parolele nu coincid");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Schimbarea a eșuat");
      setDone(true);
      setTimeout(onClose, 1400);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Schimbarea a eșuat");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
      <Card className="w-full max-w-sm rounded-b-none p-5 sm:rounded-2xl">
        <h2 className="text-base font-semibold">Schimbă parola</h2>
        {done ? (
          <p className="mt-3 text-sm font-medium text-emerald-600">
            Parola a fost schimbată. Celelalte sesiuni au fost închise.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            <Field label="Parola curentă" required>
              <input
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password"
                className={inputClass}
              />
            </Field>
            <Field label="Parola nouă" required>
              <input
                type="password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
            </Field>
            <Field label="Confirmă parola nouă" required>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className={inputClass}
              />
            </Field>

            {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

            <div className="flex gap-2">
              <Button block onClick={onClose}>
                Anulează
              </Button>
              <Button variant="primary" block onClick={save} disabled={busy}>
                {busy ? <Spinner /> : null} Salvează
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
