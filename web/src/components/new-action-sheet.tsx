"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "./app-providers";
import { Button, Card, Field, Spinner, inputClass } from "./ui";
import { PhotoInput } from "./capture/photo-input";
import {
  ACTION_PRIORITIES,
  ACTION_PRIORITY_LABEL,
  type ActionPriority,
} from "@/lib/types";
import { pullServerData } from "@/lib/offline/sync";

/** Ad-hoc action — a hazard spotted outside any inspection (PRD CA-7). */
export function NewActionSheet({ onClose }: { onClose: () => void }) {
  const { bootstrap } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<ActionPriority>("MEDIUM");
  const [assigneeId, setAssigneeId] = useState("");
  const [siteName, setSiteName] = useState("");
  const [dueDate, setDueDate] = useState(defaultDue());
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!title.trim()) {
      setError("Adaugă un titlu pentru acțiune");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          priority,
          assigneeId: assigneeId || undefined,
          siteName,
          dueDate: dueDate || undefined,
          photos,
        }),
      });
      if (!res.ok)
        throw new Error((await res.json()).error ?? "Salvarea a eșuat");
      await pullServerData();
      onClose();
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message}. Acțiunile ad-hoc necesită conexiune — inspecțiile nu.`
          : "Salvarea a eșuat",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <Card
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-b-none sm:rounded-2xl"
        style={{ paddingBottom: "var(--safe-bottom)" }}
      >
        <div className="sticky top-0 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <h2 className="flex-1 font-semibold">Adaugă o acțiune</h2>
          <button
            onClick={onClose}
            aria-label="Închide"
            className="tap flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <Field label="Ce trebuie făcut?" required>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex. Înlocuirea balustradei deteriorate de la etajul 2"
              className={inputClass}
              autoFocus
            />
          </Field>

          <Field label="Detalii">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Context pentru cine preia acțiunea"
              className={`${inputClass} resize-y`}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Prioritate">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as ActionPriority)}
                className={inputClass}
              >
                {ACTION_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {ACTION_PRIORITY_LABEL[p]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Responsabil">
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className={inputClass}
              >
                <option value="">Fără responsabil</option>
                {(bootstrap?.users ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Locație">
              <select
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className={inputClass}
              >
                <option value="">Fără locație</option>
                {(bootstrap?.sites ?? []).map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Termen limită">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Dovezi">
            <PhotoInput photos={photos} onChange={setPhotos} />
          </Field>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <div className="flex gap-2 pt-1">
            <Button block onClick={onClose}>
              Anulează
            </Button>
            <Button variant="primary" block onClick={save} disabled={saving}>
              {saving ? <Spinner /> : null} Adaugă acțiunea
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function defaultDue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}
