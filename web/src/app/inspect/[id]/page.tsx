"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useApp } from "@/components/app-providers";
import { QuestionCard } from "@/components/capture/question-card";
import { SignaturePad } from "@/components/capture/signature-pad";
import { Badge, Button, Card, Spinner, inputClass } from "@/components/ui";
import { deleteDraft, getDraft, putDraft } from "@/lib/offline/db";
import { submitDraft } from "@/lib/offline/sync";
import { scoreInspection, visibleQuestions, visibleSections } from "@/lib/scoring";
import { cn, LOCALE } from "@/lib/utils";
import type { DraftAnswer, InspectionDraft } from "@/lib/types";

export default function CapturePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { bootstrap } = useApp();

  const [draft, setDraft] = useState<InspectionDraft | null | undefined>(undefined);
  const [step, setStep] = useState(0);
  const [review, setReview] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void getDraft(id).then((d) => setDraft(d ?? null));
  }, [id]);

  /** Every mutation writes straight through to IndexedDB — no unsaved state. */
  const save = useCallback(async (next: InspectionDraft) => {
    setDraft(next);
    await putDraft(next);
    setSavedAt(new Date());
  }, []);

  const patchAnswer = useCallback(
    (questionId: string, patch: Partial<DraftAnswer>) => {
      setDraft((current) => {
        if (!current) return current;
        const existing = current.answers[questionId] ?? { questionId, value: null };
        const next: InspectionDraft = {
          ...current,
          answers: {
            ...current.answers,
            [questionId]: { ...existing, ...patch, questionId },
          },
          updatedAt: new Date().toISOString(),
        };
        void putDraft(next);
        setSavedAt(new Date());
        return next;
      });
    },
    [],
  );

  const sections = useMemo(
    () => (draft ? visibleSections(draft.body, draft.answers) : []),
    [draft],
  );

  const scored = useMemo(
    () => (draft ? scoreInspection(draft.body, draft.answers) : null),
    [draft],
  );

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step, review]);

  // ---------------------------------------------------------------- states

  if (draft === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-sm">
        <Spinner /> Se încarcă inspecția…
      </div>
    );
  }

  if (draft === null) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-lg font-semibold">Inspecția nu a fost găsită</h1>
        <p className="muted mt-1 text-sm">
          Această ciornă nu se află pe acest dispozitiv. Ciornele sunt stocate
          local și nu se transferă între dispozitive până când nu sunt trimise.
        </p>
        <Link href="/" className="mt-5 inline-block">
          <Button variant="primary">Înapoi acasă</Button>
        </Link>
      </div>
    );
  }

  const people = bootstrap?.users ?? [];
  const sites = bootstrap?.sites ?? [];
  const section = sections[step];
  const isLast = step >= sections.length - 1;
  const questions = section ? visibleQuestions(section, draft.answers) : [];
  const progress =
    scored && scored.totalCount > 0
      ? Math.round((scored.answeredCount / scored.totalCount) * 100)
      : 0;

  async function submit() {
    if (!draft || !scored) return;
    if (scored.requiredMissing.length > 0) {
      setShowErrors(true);
      const first = scored.requiredMissing[0];
      const idx = sections.findIndex((s) => s.id === first.section.id);
      if (idx >= 0) {
        setReview(false);
        setStep(idx);
        setTimeout(
          () =>
            document
              .getElementById(`q-${first.question.id}`)
              ?.scrollIntoView({ behavior: "smooth", block: "center" }),
          80,
        );
      }
      return;
    }

    const missingSignature = draft.body.signatures.find(
      (s) => s.required && !draft.signatures[s.id]?.dataUrl,
    );
    if (missingSignature) {
      setShowErrors(true);
      setReview(true);
      return;
    }

    setSubmitting(true);
    // Hands the draft to the sync queue. It stays on the device — visible in the
    // "waiting to sync" list — until the server acknowledges it.
    await submitDraft(draft);
    router.replace("/inspections?submitted=1");
  }

  // ---------------------------------------------------------------- render

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <div ref={topRef} />

      <header
        className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur"
        style={{ paddingTop: "var(--safe-top)" }}
      >
        <div className="flex items-center gap-2 px-3 py-2.5">
          <button
            onClick={() => router.push("/")}
            aria-label="Închide inspecția"
            className="tap flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)]"
          >
            <X size={20} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{draft.templateTitle}</p>
            <p className="muted truncate text-xs">
              {draft.siteName || "Fără locație"} ·{" "}
              {savedAt
                ? `salvat ${savedAt.toLocaleTimeString(LOCALE)}`
                : "salvare automată"}
            </p>
          </div>
          {scored && draft.body.scoring.enabled && scored.maxScore > 0 && (
            <Badge tone={scored.passed ? "green" : "red"}>
              {scored.percent.toFixed(0)}%
            </Badge>
          )}
        </div>

        <div
          className="h-1 bg-[var(--surface-2)]"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresul inspecției"
        >
          <div
            className="h-full bg-brand-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Section jump strip (PRD IC-9) */}
        <div className="scroll-x flex gap-1.5 px-3 py-2">
          {sections.map((s, i) => {
            const qs = visibleQuestions(s, draft.answers);
            const done = qs.every((q) => {
              const a = draft.answers[q.id];
              return !q.required || (a && a.value !== null && a.value !== undefined && a.value !== "");
            });
            return (
              <button
                key={s.id}
                onClick={() => {
                  setReview(false);
                  setStep(i);
                }}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium",
                  !review && i === step
                    ? "bg-brand-700 text-white"
                    : "border border-[var(--border)] hover:bg-[var(--surface-2)]",
                )}
              >
                {done && <Check size={12} aria-hidden />}
                {s.title}
              </button>
            );
          })}
          <button
            onClick={() => setReview(true)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium",
              review
                ? "bg-brand-700 text-white"
                : "border border-[var(--border)] hover:bg-[var(--surface-2)]",
            )}
          >
            Verifică și semnează
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-3 px-3 pb-40 pt-4">
        {review ? (
          <ReviewStep
            draft={draft}
            sites={sites}
            showErrors={showErrors}
            onSetSite={(siteId) => {
              const site = sites.find((s) => s.id === siteId);
              void save({
                ...draft,
                siteId: site?.id,
                siteName: site?.name ?? "",
                updatedAt: new Date().toISOString(),
              });
            }}
            onSign={(sigId, value) => {
              const next = { ...draft.signatures };
              if (value) next[sigId] = value;
              else delete next[sigId];
              void save({ ...draft, signatures: next, updatedAt: new Date().toISOString() });
            }}
            onJumpTo={(sectionId, questionId) => {
              const idx = sections.findIndex((s) => s.id === sectionId);
              if (idx >= 0) {
                setReview(false);
                setStep(idx);
                setTimeout(
                  () =>
                    document
                      .getElementById(`q-${questionId}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" }),
                  80,
                );
              }
            }}
          />
        ) : section ? (
          <>
            <div className="px-1">
              <h1 className="text-lg font-bold">{section.title}</h1>
              {section.description && (
                <p className="muted text-sm">{section.description}</p>
              )}
              <p className="muted mt-0.5 text-xs">
                Secțiunea {step + 1} din {sections.length} · {questions.length}{" "}
                {questions.length === 1 ? "întrebare" : "întrebări"}
              </p>
            </div>

            {questions.map((q, i) => (
              <QuestionCard
                key={q.id}
                question={q}
                answer={draft.answers[q.id]}
                index={i + 1}
                people={people}
                showRequiredError={showErrors}
                onChange={(patch) => patchAnswer(q.id, patch)}
              />
            ))}
          </>
        ) : null}

        <div className="pt-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmDiscard(true)}
            className="text-rose-600"
          >
            <Trash2 size={15} /> Renunță la această inspecție
          </Button>
        </div>
      </main>

      {/* Primary navigation lives in the thumb zone (PRD §7.2). */}
      <footer
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur"
        style={{ paddingBottom: "var(--safe-bottom)" }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-3">
          <Button
            onClick={() => {
              if (review) setReview(false);
              else setStep((s) => Math.max(0, s - 1));
            }}
            disabled={!review && step === 0}
            size="lg"
            aria-label="Secțiunea anterioară"
          >
            <ChevronLeft size={18} />
          </Button>

          {review ? (
            <Button variant="primary" size="lg" block onClick={submit} disabled={submitting}>
              {submitting ? <Spinner /> : <Send size={18} />}
              {submitting ? "Se trimite…" : "Trimite inspecția"}
            </Button>
          ) : isLast ? (
            <Button variant="primary" size="lg" block onClick={() => setReview(true)}>
              Verifică și semnează <ChevronRight size={18} />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              block
              onClick={() => setStep((s) => Math.min(sections.length - 1, s + 1))}
            >
              Secțiunea următoare <ChevronRight size={18} />
            </Button>
          )}
        </div>
      </footer>

      {confirmDiscard && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <Card className="w-full max-w-sm p-5">
            <h2 className="text-base font-semibold">
              Renunți la această inspecție?
            </h2>
            <p className="muted mt-1 text-sm">
              Tot ce ai completat până acum, inclusiv fotografiile, va fi șters
              definitiv de pe acest dispozitiv. Acțiunea nu poate fi anulată.
            </p>
            <div className="mt-4 flex gap-2">
              <Button block onClick={() => setConfirmDiscard(false)}>
                Păstrează
              </Button>
              <Button
                variant="danger"
                block
                onClick={async () => {
                  await deleteDraft(draft.id);
                  router.replace("/");
                }}
              >
                Renunță
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ review

function ReviewStep({
  draft,
  sites,
  showErrors,
  onSetSite,
  onSign,
  onJumpTo,
}: {
  draft: InspectionDraft;
  sites: { id: string; name: string; code: string | null }[];
  showErrors: boolean;
  onSetSite: (siteId: string) => void;
  onSign: (
    sigId: string,
    value: { signerName: string; dataUrl: string } | null,
  ) => void;
  onJumpTo: (sectionId: string, questionId: string) => void;
}) {
  const scored = scoreInspection(draft.body, draft.answers);
  const failures = useMemo(() => {
    const out: { question: string; section: string; id: string; sectionId: string }[] = [];
    for (const s of visibleSections(draft.body, draft.answers)) {
      for (const q of visibleQuestions(s, draft.answers)) {
        const a = draft.answers[q.id];
        if (!a) continue;
        const ids = Array.isArray(a.value) ? a.value.map(String) : [String(a.value)];
        if (q.options?.some((o) => o.isFailure && ids.includes(o.id))) {
          out.push({ question: q.text, section: s.title, id: q.id, sectionId: s.id });
        }
      }
    }
    return out;
  }, [draft]);

  const actionCount = Object.values(draft.answers).filter((a) => a.action).length;
  const photoCount = Object.values(draft.answers).reduce(
    (n, a) =>
      n +
      (a.photos?.length ?? 0) +
      (Array.isArray(a.value) && typeof a.value[0] === "string" && String(a.value[0]).startsWith("data:")
        ? a.value.length
        : 0),
    0,
  );

  return (
    <div className="space-y-3">
      <h1 className="px-1 text-lg font-bold">Verifică și semnează</h1>

      <Card className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
        <Stat
          label="Completate"
          value={`${scored.answeredCount}/${scored.totalCount}`}
        />
        <Stat label="Neconformități" value={String(scored.failedCount)} tone="bad" />
        <Stat label="Acțiuni generate" value={String(actionCount)} />
        <Stat
          label="Scor"
          value={
            draft.body.scoring.enabled && scored.maxScore > 0
              ? `${scored.percent.toFixed(0)}%`
              : "—"
          }
          tone={
            draft.body.scoring.enabled && scored.maxScore > 0
              ? scored.passed
                ? "good"
                : "bad"
              : undefined
          }
        />
      </Card>

      <Card className="p-4">
        <label className="mb-1.5 block text-sm font-medium">Locație</label>
        <select
          value={draft.siteId ?? ""}
          onChange={(e) => onSetSite(e.target.value)}
          className={inputClass}
        >
          <option value="">Nicio locație selectată</option>
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <p className="muted mt-2 flex items-center gap-1.5 text-xs">
          <MapPin size={13} aria-hidden />
          {draft.latitude
            ? `Coordonate GPS: ${draft.latitude.toFixed(5)}, ${draft.longitude?.toFixed(5)}`
            : "Fără marcaj GPS"}
          {" · "}
          {photoCount} {photoCount === 1 ? "fotografie" : "fotografii"}
        </p>
      </Card>

      {scored.requiredMissing.length > 0 && (
        <Card className="border-rose-400 p-4">
          <p className="flex items-center gap-2 font-semibold text-rose-600">
            <AlertTriangle size={16} aria-hidden />
            {scored.requiredMissing.length}{" "}
            {scored.requiredMissing.length === 1
              ? "întrebare obligatorie fără răspuns"
              : "întrebări obligatorii fără răspuns"}
          </p>
          <ul className="mt-2 space-y-1.5">
            {scored.requiredMissing.slice(0, 8).map(({ section, question }) => (
              <li key={question.id}>
                <button
                  onClick={() => onJumpTo(section.id, question.id)}
                  className="text-left text-sm text-brand-700 underline dark:text-brand-300"
                >
                  {section.title} — {question.text}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {failures.length > 0 && (
        <Card className="p-4">
          <p className="mb-2 font-semibold">Neconformități ({failures.length})</p>
          <ul className="space-y-1.5">
            {failures.map((f) => (
              <li key={f.id}>
                <button
                  onClick={() => onJumpTo(f.sectionId, f.id)}
                  className="text-left text-sm text-rose-600 underline"
                >
                  {f.section} — {f.question}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {draft.body.signatures.map((sig) => (
        <div key={sig.id}>
          <SignaturePad
            role={sig.role}
            required={sig.required}
            value={draft.signatures[sig.id]}
            onChange={(v) => onSign(sig.id, v)}
          />
          {showErrors && sig.required && !draft.signatures[sig.id]?.dataUrl && (
            <p className="mt-1 px-1 text-xs font-medium text-rose-600">
              Semnătura ({sig.role}) este obligatorie
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "good" | "bad";
}) {
  return (
    <div>
      <p className="muted text-xs">{label}</p>
      <p
        className={cn(
          "text-xl font-bold tabular-nums",
          tone === "good" && "text-emerald-600",
          tone === "bad" && value !== "0" && "text-rose-600",
        )}
      >
        {value}
      </p>
    </div>
  );
}
