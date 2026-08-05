"use client";

import { useEffect, useState } from "react";
import { BellRing, Camera, Info, MapPin, MessageSquarePlus, Wrench } from "lucide-react";
import type {
  ActionPriority,
  DraftAction,
  DraftAnswer,
  Question,
} from "@/lib/types";
import { ACTION_PRIORITIES, ACTION_PRIORITY_LABEL } from "@/lib/types";
import { evaluateResponse } from "@/lib/scoring";
import { getNativePosition } from "@/lib/native";
import { cn } from "@/lib/utils";
import { Badge, Button, inputClass } from "../ui";
import { PhotoInput } from "./photo-input";
import { SignaturePad } from "./signature-pad";

interface Props {
  question: Question;
  answer?: DraftAnswer;
  index: number;
  people: { id: string; name: string }[];
  showRequiredError?: boolean;
  onChange: (patch: Partial<DraftAnswer>) => void;
}

export function QuestionCard({
  question,
  answer,
  index,
  people,
  showRequiredError,
  onChange,
}: Props) {
  const [showNotes, setShowNotes] = useState(Boolean(answer?.notes));
  const [showPhotos, setShowPhotos] = useState(Boolean(answer?.photos?.length));
  const evaluation = evaluateResponse(question, answer);
  const missing = showRequiredError && question.required && !evaluation.answered;

  // Selecting a failing option opens a prefilled corrective action (PRD TB-6),
  // pre-assigned to whoever owns this checklist line.
  useEffect(() => {
    if (evaluation.isFailure && question.autoAction && !answer?.action) {
      onChange({
        action: {
          title: question.text,
          description: "",
          priority: question.autoActionPriority ?? "MEDIUM",
          assigneeId: question.defaultAssigneeId,
          dueDate: defaultDueDate(question.autoActionPriority ?? "MEDIUM"),
          photos: [],
        },
      });
    }
    if (!evaluation.isFailure && answer?.action) {
      onChange({ action: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation.isFailure]);

  return (
    <div
      className={cn(
        "card p-4",
        evaluation.isFailure && "border-l-4 border-l-rose-500",
        missing && "border-rose-400",
      )}
      id={`q-${question.id}`}
    >
      <div className="mb-3 flex items-start gap-2.5">
        <span className="muted mt-0.5 text-xs font-semibold tabular-nums">
          {index}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">
            {question.text}
            {question.required && <span className="ml-1 text-rose-500">*</span>}
          </p>
          {question.helpText && (
            <p className="muted mt-1 flex items-start gap-1.5 text-xs">
              <Info size={13} className="mt-0.5 shrink-0" aria-hidden />
              {question.helpText}
            </p>
          )}
          {missing && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              Această întrebare este obligatorie
            </p>
          )}
        </div>
      </div>

      <AnswerControl
        question={question}
        answer={answer}
        people={people}
        onChange={onChange}
      />

      {/* Notes / photos stay collapsed so the common path is one tap. */}
      {(question.allowNotes || question.allowPhotos) &&
        question.type !== "photo" &&
        question.type !== "signature" && (
          <div className="mt-3 flex flex-wrap gap-2">
            {question.allowNotes && !showNotes && (
              <Button size="sm" variant="ghost" onClick={() => setShowNotes(true)}>
                <MessageSquarePlus size={15} /> Notă
              </Button>
            )}
            {question.allowPhotos && !showPhotos && (
              <Button size="sm" variant="ghost" onClick={() => setShowPhotos(true)}>
                <Camera size={15} /> Foto
                {answer?.photos?.length ? ` (${answer.photos.length})` : ""}
              </Button>
            )}
          </div>
        )}

      {showNotes && question.allowNotes && (
        <textarea
          value={answer?.notes ?? ""}
          onChange={(e) => onChange({ notes: e.target.value })}
          placeholder="Adaugă o notă…"
          aria-label={`Notă pentru: ${question.text}`}
          rows={2}
          className={`${inputClass} mt-2.5 resize-y`}
        />
      )}

      {showPhotos && question.allowPhotos && question.type !== "photo" && (
        <div className="mt-2.5">
          <PhotoInput
            photos={answer?.photos ?? []}
            onChange={(photos) => onChange({ photos })}
          />
        </div>
      )}

      {answer?.action && (
        <ActionComposer
          action={answer.action}
          people={people}
          isDefaultOwner={
            Boolean(question.defaultAssigneeId) &&
            answer.action.assigneeId === question.defaultAssigneeId
          }
          onChange={(action) => onChange({ action })}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ controls

function AnswerControl({
  question,
  answer,
  people,
  onChange,
}: {
  question: Question;
  answer?: DraftAnswer;
  people: { id: string; name: string }[];
  onChange: (patch: Partial<DraftAnswer>) => void;
}) {
  const value = answer?.value;

  switch (question.type) {
    case "yesno":
    case "choice": {
      const options = question.options ?? [];
      return (
        <div
          role="radiogroup"
          aria-label={question.text}
          className={cn(
            "grid gap-2",
            options.length <= 3 ? `grid-cols-${options.length}` : "grid-cols-2",
          )}
          style={{
            gridTemplateColumns:
              options.length <= 3 ? `repeat(${options.length}, minmax(0,1fr))` : undefined,
          }}
        >
          {options.map((o) => {
            const selected = value === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ value: selected ? null : o.id })}
                className={cn(
                  "min-h-[52px] rounded-xl border px-2 text-sm font-semibold transition-colors",
                  selected
                    ? optionSelectedClass(o.color, o.isFailure)
                    : "border-[var(--border)] hover:bg-[var(--surface-2)]",
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      );
    }

    case "multichoice": {
      const options = question.options ?? [];
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="flex flex-wrap gap-2" role="group" aria-label={question.text}>
          {options.map((o) => {
            const on = selected.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    value: on
                      ? selected.filter((id) => id !== o.id)
                      : [...selected, o.id],
                  })
                }
                className={cn(
                  "min-h-[48px] rounded-xl border px-3.5 text-sm font-medium",
                  on
                    ? optionSelectedClass(o.color, o.isFailure)
                    : "border-[var(--border)] hover:bg-[var(--surface-2)]",
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      );
    }

    case "text":
      return (
        <textarea
          value={(value as string) ?? ""}
          onChange={(e) => onChange({ value: e.target.value })}
          placeholder={question.placeholder ?? "Scrie răspunsul"}
          aria-label={question.text}
          rows={3}
          className={`${inputClass} resize-y`}
        />
      );

    case "number":
      return (
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            value={(value as number) ?? ""}
            min={question.min}
            max={question.max}
            step={question.step ?? "any"}
            onChange={(e) =>
              onChange({ value: e.target.value === "" ? null : Number(e.target.value) })
            }
            aria-label={question.text}
            className={inputClass}
          />
          {question.unit && <span className="muted shrink-0 text-sm">{question.unit}</span>}
        </div>
      );

    case "date":
      return (
        <input
          type="date"
          value={(value as string) ?? ""}
          onChange={(e) => onChange({ value: e.target.value || null })}
          aria-label={question.text}
          className={inputClass}
        />
      );

    case "slider": {
      const min = question.min ?? 0;
      const max = question.max ?? 10;
      const current = typeof value === "number" ? value : null;
      return (
        <div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={min}
              max={max}
              step={question.step ?? 1}
              value={current ?? min}
              onChange={(e) => onChange({ value: Number(e.target.value) })}
              aria-label={question.text}
              className="h-11 flex-1 accent-[var(--color-brand-600)]"
            />
            <span className="min-w-[3ch] text-right text-lg font-bold tabular-nums">
              {current ?? "–"}
            </span>
          </div>
          <div className="muted flex justify-between text-xs">
            <span>{min}</span>
            <span>{max}</span>
          </div>
        </div>
      );
    }

    case "checkbox":
      return (
        <button
          type="button"
          role="checkbox"
          aria-checked={Boolean(value)}
          onClick={() => onChange({ value: !value })}
          className={cn(
            "tap flex w-full items-center gap-3 rounded-xl border px-3.5 text-left text-sm font-medium",
            value
              ? "border-emerald-500 bg-emerald-500/10"
              : "border-[var(--border)] hover:bg-[var(--surface-2)]",
          )}
        >
          <span
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-md border-2",
              value ? "border-emerald-600 bg-emerald-600 text-white" : "border-[var(--border)]",
            )}
            aria-hidden
          >
            {value ? "✓" : ""}
          </span>
          {value ? "Confirmat" : "Apasă pentru a confirma"}
        </button>
      );

    case "photo":
      return (
        <PhotoInput
          photos={(value as string[]) ?? []}
          onChange={(photos) => onChange({ value: photos })}
        />
      );

    case "signature":
      return (
        <SignaturePad
          role={question.text}
          value={value as { signerName: string; dataUrl: string } | undefined}
          onChange={(v) => onChange({ value: v })}
        />
      );

    case "location":
      return <LocationControl value={value} onChange={onChange} />;

    case "person":
      return (
        <select
          value={(value as string) ?? ""}
          onChange={(e) => onChange({ value: e.target.value || null })}
          aria-label={question.text}
          className={inputClass}
        >
          <option value="">Alege o persoană</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      );

    default:
      return (
        <input
          value={(value as string) ?? ""}
          onChange={(e) => onChange({ value: e.target.value })}
          aria-label={question.text}
          className={inputClass}
        />
      );
  }
}

function LocationControl({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (patch: Partial<DraftAnswer>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coords = value as { lat: number; lng: number } | undefined;

  /** Native GPS inside the Android shell, browser geolocation otherwise. */
  async function capture() {
    setBusy(true);
    setError(null);
    try {
      const native = await getNativePosition();
      if (native) {
        onChange({ value: { lat: native.latitude, lng: native.longitude } });
        return;
      }
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            onChange({
              value: { lat: pos.coords.latitude, lng: pos.coords.longitude },
            });
            resolve();
          },
          (err) => {
            setError(err.message || "Locația nu a putut fi obținută");
            resolve();
          },
          { enableHighAccuracy: true, timeout: 10_000 },
        );
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Locația nu a putut fi obținută",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Button
        type="button"
        onClick={capture}
        disabled={busy}
      >
        <MapPin size={16} />{" "}
        {busy
          ? "Se localizează…"
          : coords
            ? "Actualizează locația"
            : "Preia locația"}
      </Button>
      {coords && (
        <p className="muted mt-1.5 text-xs tabular-nums">
          {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
        </p>
      )}
      {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ action

function ActionComposer({
  action,
  people,
  isDefaultOwner,
  onChange,
}: {
  action: DraftAction;
  people: { id: string; name: string }[];
  isDefaultOwner?: boolean;
  onChange: (a: DraftAction) => void;
}) {
  const set = (patch: Partial<DraftAction>) => onChange({ ...action, ...patch });
  const assignee = people.find((p) => p.id === action.assigneeId);

  return (
    <div className="mt-3 rounded-xl border border-amber-400/50 bg-amber-500/8 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <Wrench size={15} className="text-amber-600" aria-hidden />
        <span className="text-sm font-semibold">Acțiune corectivă</span>
        <Badge tone="amber">Generată automat</Badge>
        {isDefaultOwner && <Badge tone="blue">Responsabil predefinit</Badge>}
      </div>

      <input
        value={action.title}
        onChange={(e) => set({ title: e.target.value })}
        placeholder="Ce trebuie făcut?"
        aria-label="Titlul acțiunii"
        className={`${inputClass} mb-2`}
      />
      <textarea
        value={action.description}
        onChange={(e) => set({ description: e.target.value })}
        placeholder="Detalii pentru cine remediază…"
        aria-label="Descrierea acțiunii"
        rows={2}
        className={`${inputClass} mb-2 resize-y`}
      />

      <div className="mb-2 grid gap-2 sm:grid-cols-2">
        <select
          value={action.priority}
          onChange={(e) => set({ priority: e.target.value as ActionPriority })}
          aria-label="Prioritate"
          className={inputClass}
        >
          {ACTION_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              Prioritate {ACTION_PRIORITY_LABEL[p].toLowerCase()}
            </option>
          ))}
        </select>
        <select
          value={action.assigneeId ?? ""}
          onChange={(e) => set({ assigneeId: e.target.value || undefined })}
          aria-label="Responsabil"
          className={inputClass}
        >
          <option value="">Fără responsabil</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <input
        type="date"
        value={action.dueDate ?? ""}
        onChange={(e) => set({ dueDate: e.target.value || undefined })}
        aria-label="Termen limită"
        className={`${inputClass} mb-2`}
      />

      <p className="muted mb-2 flex items-start gap-1.5 text-xs">
        <BellRing size={13} className="mt-0.5 shrink-0" aria-hidden />
        {assignee
          ? `${assignee.name} va fi notificat la trimiterea inspecției.`
          : "Nimeni nu e responsabil — nu se trimite nicio notificare. Alege o persoană mai sus."}
      </p>

      <PhotoInput
        photos={action.photos ?? []}
        onChange={(photos) => set({ photos })}
        label="Dovezi"
      />
    </div>
  );
}

// ------------------------------------------------------------------ helpers

function optionSelectedClass(color?: string, isFailure?: boolean): string {
  if (isFailure || color === "red")
    return "border-rose-500 bg-rose-500 text-white";
  if (color === "green") return "border-emerald-600 bg-emerald-600 text-white";
  if (color === "amber") return "border-amber-500 bg-amber-500 text-white";
  return "border-brand-700 bg-brand-700 text-white";
}

function defaultDueDate(priority: ActionPriority): string {
  const days = priority === "CRITICAL" ? 1 : priority === "HIGH" ? 3 : 14;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
