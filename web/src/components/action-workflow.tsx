"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button, Card, Field, Spinner, inputClass } from "./ui";
import { PhotoInput } from "./capture/photo-input";
import {
  ACTION_STATUS_FLOW,
  ACTION_STATUS_LABEL,
  ACTION_PRIORITIES,
  ACTION_PRIORITY_LABEL,
  type ActionStatus,
} from "@/lib/types";
import { pullServerData } from "@/lib/offline/sync";

interface Props {
  action: {
    id: string;
    status: string;
    priority: string;
    assigneeId: string | null;
    dueDate: string;
    closureNote: string;
    mediaCount: number;
  };
  people: { id: string; name: string }[];
  currentUserId: string;
}

export function ActionWorkflow({ action, people, currentUserId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closureNote, setClosureNote] = useState(action.closureNote);
  const [photos, setPhotos] = useState<string[]>([]);
  const [comment, setComment] = useState("");

  const status = action.status as ActionStatus;
  const nextStates = ACTION_STATUS_FLOW[status] ?? [];
  const needsEvidence = nextStates.includes("COMPLETED");

  async function patch(payload: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/actions/${action.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok)
        throw new Error((await res.json()).error ?? "Actualizarea a eșuat");
      setPhotos([]);
      await pullServerData();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Actualizarea a eșuat");
    } finally {
      setBusy(false);
    }
  }

  async function addComment() {
    if (!comment.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/actions/${action.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: comment }),
      });
      if (!res.ok)
        throw new Error((await res.json()).error ?? "Comentariul nu a putut fi adăugat");
      setComment("");
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Comentariul nu a putut fi adăugat",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 p-5">
      <h2 className="font-semibold">Actualizează această acțiune</h2>

      {needsEvidence && (
        <>
          <Field
            label="Dovadă de închidere"
            hint="Este necesară o notă sau o fotografie înainte ca acțiunea să poată fi finalizată."
          >
            <textarea
              value={closureNote}
              onChange={(e) => setClosureNote(e.target.value)}
              rows={2}
              placeholder="Ce s-a făcut pentru remediere?"
              className={`${inputClass} resize-y`}
            />
          </Field>
          <PhotoInput photos={photos} onChange={setPhotos} label="Dovezi" />
        </>
      )}

      {nextStates.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {nextStates.map((next) => (
            <Button
              key={next}
              variant={
                next === "VERIFIED" ? "success" : next === "REJECTED" ? "danger" : "primary"
              }
              disabled={busy}
              onClick={() => patch({ status: next, closureNote, photos })}
            >
              {busy ? <Spinner /> : null}
              {next === "COMPLETED"
                ? "Marchează ca finalizată"
                : next === "VERIFIED"
                  ? "Verifică și închide"
                  : next === "REJECTED"
                    ? "Respinge — nerezolvată"
                    : next === "IN_PROGRESS"
                      ? "Preia în lucru"
                      : ACTION_STATUS_LABEL[next]}
            </Button>
          ))}
        </div>
      ) : (
        <p className="muted text-sm">
          Această acțiune este închisă. Pentru redeschidere, ridică una nouă.
        </p>
      )}

      {status === "COMPLETED" && action.assigneeId === currentUserId && (
        <p className="muted text-sm">
          Tu ai finalizat această acțiune, deci verificarea trebuie făcută de
          altcineva.
        </p>
      )}

      <div className="grid gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-3">
        <Field label="Responsabil">
          <select
            value={action.assigneeId ?? ""}
            onChange={(e) => patch({ assigneeId: e.target.value || null })}
            disabled={busy}
            className={inputClass}
          >
            <option value="">Fără responsabil</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Prioritate">
          <select
            value={action.priority}
            onChange={(e) => patch({ priority: e.target.value })}
            disabled={busy}
            className={inputClass}
          >
            {ACTION_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {ACTION_PRIORITY_LABEL[p]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Termen limită">
          <input
            type="date"
            value={action.dueDate}
            onChange={(e) => patch({ dueDate: e.target.value || null })}
            disabled={busy}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="border-t border-[var(--border)] pt-4">
        <Field label="Adaugă un comentariu">
          <div className="flex gap-2">
            <input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void addComment();
                }
              }}
              placeholder="Lasă o notă pentru echipă"
              className={inputClass}
            />
            <Button
              variant="primary"
              onClick={addComment}
              disabled={busy || !comment.trim()}
              aria-label="Trimite comentariul"
            >
              <Send size={16} />
            </Button>
          </div>
        </Field>
      </div>

      {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
    </Card>
  );
}
