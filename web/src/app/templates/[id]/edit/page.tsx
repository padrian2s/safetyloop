"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BellRing,
  ChevronDown,
  ChevronUp,
  History,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Field,
  Spinner,
  inputClass,
} from "@/components/ui";
import { useApp } from "@/components/app-providers";
import { LOCALE, uid } from "@/lib/utils";
import type {
  ActionPriority,
  Question,
  QuestionOption,
  QuestionType,
  Section,
  TemplateBody,
} from "@/lib/types";
import { ACTION_PRIORITIES, ACTION_PRIORITY_LABEL } from "@/lib/types";

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "yesno", label: "Da / Nu / N-A" },
  { value: "choice", label: "Alegere unică" },
  { value: "multichoice", label: "Alegere multiplă" },
  { value: "text", label: "Text liber" },
  { value: "number", label: "Număr" },
  { value: "date", label: "Dată" },
  { value: "slider", label: "Cursor / notare" },
  { value: "checkbox", label: "Bifă" },
  { value: "photo", label: "Fotografie" },
  { value: "signature", label: "Semnătură" },
  { value: "location", label: "Locație GPS" },
  { value: "person", label: "Selectare persoană" },
];

const SCORED_TYPES: QuestionType[] = ["yesno", "choice", "multichoice"];

interface TemplateData {
  id: string;
  title: string;
  description: string;
  category: string;
  version: number;
  body: TemplateBody;
  history: { id: string; version: number; changeNote: string; createdAt: string }[];
}

export default function TemplateBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { bootstrap } = useApp();
  const people = bootstrap?.users ?? [];
  const [data, setData] = useState<TemplateData | null>(null);
  const [body, setBody] = useState<TemplateBody | null>(null);
  const [meta, setMeta] = useState({ title: "", description: "", category: "" });
  const [changeNote, setChangeNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/templates/${id}`, { cache: "no-store" });
      if (!res.ok) {
        setError("Șablonul nu a fost găsit");
        return;
      }
      const t: TemplateData = await res.json();
      setData(t);
      setBody(t.body);
      setMeta({ title: t.title, description: t.description, category: t.category });
      setOpenSection(t.body?.sections[0]?.id ?? null);
    })();
  }, [id]);

  const questionCount = useMemo(
    () => body?.sections.reduce((n, s) => n + s.questions.length, 0) ?? 0,
    [body],
  );

  /** Every question in the template, for the conditional-logic picker. */
  const allQuestions = useMemo(
    () =>
      (body?.sections ?? []).flatMap((s) =>
        s.questions
          .filter((q) => (q.options?.length ?? 0) > 0)
          .map((q) => ({ ...q, sectionTitle: s.title })),
      ),
    [body],
  );

  function updateSection(sectionId: string, patch: Partial<Section>) {
    setBody((b) =>
      b
        ? {
            ...b,
            sections: b.sections.map((s) =>
              s.id === sectionId ? { ...s, ...patch } : s,
            ),
          }
        : b,
    );
  }

  function updateQuestion(
    sectionId: string,
    questionId: string,
    patch: Partial<Question>,
  ) {
    setBody((b) =>
      b
        ? {
            ...b,
            sections: b.sections.map((s) =>
              s.id !== sectionId
                ? s
                : {
                    ...s,
                    questions: s.questions.map((q) =>
                      q.id === questionId ? { ...q, ...patch } : q,
                    ),
                  },
            ),
          }
        : b,
    );
  }

  function moveSection(index: number, dir: -1 | 1) {
    setBody((b) => {
      if (!b) return b;
      const next = [...b.sections];
      const target = index + dir;
      if (target < 0 || target >= next.length) return b;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...b, sections: next };
    });
  }

  function moveQuestion(sectionId: string, index: number, dir: -1 | 1) {
    setBody((b) =>
      b
        ? {
            ...b,
            sections: b.sections.map((s) => {
              if (s.id !== sectionId) return s;
              const qs = [...s.questions];
              const target = index + dir;
              if (target < 0 || target >= qs.length) return s;
              [qs[index], qs[target]] = [qs[target], qs[index]];
              return { ...s, questions: qs };
            }),
          }
        : b,
    );
  }

  async function save() {
    if (!body) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/templates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...meta, body, changeNote }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Salvarea a eșuat");
      setSaved(true);
      setChangeNote("");
      setTimeout(() => setSaved(false), 2500);
      const refreshed = await fetch(`/api/templates/${id}`, { cache: "no-store" });
      if (refreshed.ok) setData(await refreshed.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Salvarea a eșuat");
    } finally {
      setSaving(false);
    }
  }

  if (error && !body) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">{error}</p>
        <Link href="/templates" className="mt-4 inline-block">
          <Button>Înapoi la șabloane</Button>
        </Link>
      </div>
    );
  }

  if (!body || !data) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm">
        <Spinner /> Se încarcă editorul…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/templates"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 dark:text-brand-300"
        >
          <ArrowLeft size={16} /> Șabloane
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone="slate">v{data.version} publicată</Badge>
          <Button size="sm" onClick={() => setShowHistory((v) => !v)}>
            <History size={15} /> Istoric
          </Button>
        </div>
      </div>

      {showHistory && (
        <Card className="p-4">
          <h2 className="mb-2 font-semibold">Istoricul versiunilor</h2>
          <ul className="space-y-1.5 text-sm">
            {data.history.map((h) => (
              <li key={h.id} className="flex items-baseline gap-2">
                <Badge tone="slate">v{h.version}</Badge>
                <span className="flex-1">{h.changeNote}</span>
                <span className="muted text-xs">
                  {new Date(h.createdAt).toLocaleDateString(LOCALE)}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted mt-3 text-xs">
            Inspecțiile rămân legate de versiunea pe care au fost completate — editarea
            de aici nu rescrie niciodată istoricul.
          </p>
        </Card>
      )}

      <Card className="space-y-3 p-5">
        <Field label="Titlul șablonului" required>
          <input
            value={meta.title}
            onChange={(e) => setMeta({ ...meta, title: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Descriere">
          <textarea
            value={meta.description}
            onChange={(e) => setMeta({ ...meta, description: e.target.value })}
            rows={2}
            className={`${inputClass} resize-y`}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Categorie">
            <input
              value={meta.category}
              onChange={(e) => setMeta({ ...meta, category: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Punctaj">
            <select
              value={body.scoring.enabled ? "on" : "off"}
              onChange={(e) =>
                setBody({
                  ...body,
                  scoring: { ...body.scoring, enabled: e.target.value === "on" },
                })
              }
              className={inputClass}
            >
              <option value="on">Activat</option>
              <option value="off">Dezactivat</option>
            </select>
          </Field>
          <Field label="Prag de conformitate" hint="% de la care inspecția este considerată conformă">
            <input
              type="number"
              min={0}
              max={100}
              value={body.scoring.passThreshold}
              onChange={(e) =>
                setBody({
                  ...body,
                  scoring: { ...body.scoring, passThreshold: Number(e.target.value) },
                })
              }
              disabled={!body.scoring.enabled}
              className={inputClass}
            />
          </Field>
        </div>
        <p className="muted text-sm">
          {body.sections.length}{" "}
          {body.sections.length === 1 ? "secțiune" : "secțiuni"} · {questionCount}{" "}
          {questionCount === 1 ? "întrebare" : "întrebări"}
        </p>
      </Card>

      {/* ------------------------------------------------------- sections */}
      {body.sections.map((section, si) => {
        const open = openSection === section.id;
        return (
          <Card key={section.id} className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
              <button
                onClick={() => setOpenSection(open ? null : section.id)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                aria-expanded={open}
              >
                {open ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{section.title}</span>
                  <span className="muted block text-xs">
                    {section.questions.length}{" "}
                    {section.questions.length === 1 ? "întrebare" : "întrebări"}
                    {section.whenQuestionId ? " · condiționată" : ""}
                  </span>
                </span>
              </button>
              <button
                onClick={() => moveSection(si, -1)}
                disabled={si === 0}
                aria-label="Mută secțiunea mai sus"
                className="tap flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)] disabled:opacity-30"
              >
                <ChevronUp size={16} />
              </button>
              <button
                onClick={() => moveSection(si, 1)}
                disabled={si === body.sections.length - 1}
                aria-label="Mută secțiunea mai jos"
                className="tap flex items-center justify-center rounded-lg hover:bg-[var(--surface-2)] disabled:opacity-30"
              >
                <ChevronDown size={16} />
              </button>
              <button
                onClick={() =>
                  setBody({
                    ...body,
                    sections: body.sections.filter((s) => s.id !== section.id),
                  })
                }
                aria-label="Șterge secțiunea"
                className="tap flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-500/10"
              >
                <Trash2 size={16} />
              </button>
            </div>

            {open && (
              <div className="space-y-3 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Titlul secțiunii">
                    <input
                      value={section.title}
                      onChange={(e) =>
                        updateSection(section.id, { title: e.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Descriere">
                    <input
                      value={section.description ?? ""}
                      onChange={(e) =>
                        updateSection(section.id, { description: e.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>

                <ConditionEditor
                  label="Afișează această secțiune doar când"
                  questions={allQuestions.filter(
                    (q) => !section.questions.some((sq) => sq.id === q.id),
                  )}
                  whenQuestionId={section.whenQuestionId}
                  whenValues={section.whenValues}
                  onChange={(patch) => updateSection(section.id, patch)}
                />

                {section.questions.map((question, qi) => (
                  <QuestionEditor
                    key={question.id}
                    question={question}
                    index={qi}
                    total={section.questions.length}
                    scoringEnabled={body.scoring.enabled}
                    people={people}
                    availableConditions={allQuestions.filter((q) => q.id !== question.id)}
                    onMove={(dir) => moveQuestion(section.id, qi, dir)}
                    onChange={(patch) => updateQuestion(section.id, question.id, patch)}
                    onDelete={() =>
                      updateSection(section.id, {
                        questions: section.questions.filter((q) => q.id !== question.id),
                      })
                    }
                  />
                ))}

                <Button
                  block
                  onClick={() =>
                    updateSection(section.id, {
                      questions: [...section.questions, newQuestion()],
                    })
                  }
                >
                  <Plus size={16} /> Adaugă întrebare
                </Button>
              </div>
            )}
          </Card>
        );
      })}

      <Button
        block
        onClick={() => {
          const s: Section = {
            id: uid("s"),
            title: `Secțiunea ${body.sections.length + 1}`,
            questions: [newQuestion()],
          };
          setBody({ ...body, sections: [...body.sections, s] });
          setOpenSection(s.id);
        }}
      >
        <Plus size={16} /> Adaugă secțiune
      </Button>

      {/* ----------------------------------------------------- signatures */}
      <Card className="p-5">
        <h2 className="mb-3 font-semibold">Semnături</h2>
        <div className="space-y-2">
          {body.signatures.map((sig) => (
            <div key={sig.id} className="flex items-center gap-2">
              <input
                value={sig.role}
                onChange={(e) =>
                  setBody({
                    ...body,
                    signatures: body.signatures.map((s) =>
                      s.id === sig.id ? { ...s, role: e.target.value } : s,
                    ),
                  })
                }
                className={inputClass}
                aria-label="Rolul semnatarului"
              />
              <label className="flex shrink-0 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={sig.required}
                  onChange={(e) =>
                    setBody({
                      ...body,
                      signatures: body.signatures.map((s) =>
                        s.id === sig.id ? { ...s, required: e.target.checked } : s,
                      ),
                    })
                  }
                  className="h-5 w-5"
                />
                Obligatorie
              </label>
              <button
                onClick={() =>
                  setBody({
                    ...body,
                    signatures: body.signatures.filter((s) => s.id !== sig.id),
                  })
                }
                aria-label="Șterge semnătura"
                className="tap flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-500/10"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <Button
          className="mt-3"
          size="sm"
          onClick={() =>
            setBody({
              ...body,
              signatures: [
                ...body.signatures,
                { id: uid("sig"), role: "Semnatar", required: false },
              ],
            })
          }
        >
          <Plus size={15} /> Adaugă bloc de semnătură
        </Button>
      </Card>

      {/* ---------------------------------------------------------- save */}
      <div
        className="sticky bottom-0 -mx-4 border-t border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8"
        style={{ paddingBottom: "calc(0.75rem + var(--safe-bottom))" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={changeNote}
            onChange={(e) => setChangeNote(e.target.value)}
            placeholder="Ce s-a modificat? (opțional)"
            aria-label="Notă de modificare"
            className={`${inputClass} min-w-0 flex-1`}
          />
          <Button variant="primary" onClick={save} disabled={saving}>
            {saving ? <Spinner /> : <Save size={16} />}
            {saved ? "Salvat ca versiune nouă" : "Salvează"}
          </Button>
        </div>
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ question

function QuestionEditor({
  question,
  index,
  total,
  scoringEnabled,
  people,
  availableConditions,
  onChange,
  onDelete,
  onMove,
}: {
  question: Question;
  index: number;
  total: number;
  scoringEnabled: boolean;
  people: { id: string; name: string; role: string }[];
  availableConditions: (Question & { sectionTitle: string })[];
  onChange: (patch: Partial<Question>) => void;
  onDelete: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasOptions = SCORED_TYPES.includes(question.type);
  const owner = people.find((p) => p.id === question.defaultAssigneeId);

  return (
    <div className="rounded-xl border border-[var(--border)] p-3.5">
      <div className="flex items-start gap-2">
        <span className="muted mt-3 text-xs font-semibold tabular-nums">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <input
            value={question.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="Textul întrebării"
            aria-label="Textul întrebării"
            className={inputClass}
          />
          <div className="flex flex-wrap gap-2">
            <select
              value={question.type}
              onChange={(e) => {
                const type = e.target.value as QuestionType;
                onChange({
                  type,
                  options: SCORED_TYPES.includes(type)
                    ? (question.options ?? defaultOptions())
                    : undefined,
                });
              }}
              aria-label="Tipul întrebării"
              className={`${inputClass} max-w-[190px]`}
            >
              {QUESTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={question.required ?? false}
                onChange={(e) => onChange({ required: e.target.checked })}
                className="h-5 w-5"
              />
              Obligatorie
            </label>
            <Button size="sm" variant="ghost" onClick={() => setExpanded((v) => !v)}>
              {expanded ? "Mai puțin" : "Mai mult"}
            </Button>
            {owner && (
              <span className="inline-flex items-center gap-1 self-center rounded-md bg-sky-500/14 px-2 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                <BellRing size={12} aria-hidden />
                {owner.name}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col">
          <button
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="Mută întrebarea mai sus"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-2)] disabled:opacity-30"
          >
            <ChevronUp size={15} />
          </button>
          <button
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="Mută întrebarea mai jos"
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--surface-2)] disabled:opacity-30"
          >
            <ChevronDown size={15} />
          </button>
          <button
            onClick={onDelete}
            aria-label="Șterge întrebarea"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-500/10"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-[var(--border)] pt-3">
          <Field label="Text ajutător">
            <input
              value={question.helpText ?? ""}
              onChange={(e) => onChange({ helpText: e.target.value })}
              placeholder="Indicație afișată sub întrebare"
              className={inputClass}
            />
          </Field>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={question.allowNotes ?? false}
                onChange={(e) => onChange({ allowNotes: e.target.checked })}
                className="h-5 w-5"
              />
              Permite note
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={question.allowPhotos ?? false}
                onChange={(e) => onChange({ allowPhotos: e.target.checked })}
                className="h-5 w-5"
              />
              Permite fotografii
            </label>
            {hasOptions && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={question.autoAction ?? false}
                  onChange={(e) => onChange({ autoAction: e.target.checked })}
                  className="h-5 w-5"
                />
                Generează automat acțiune la neconformitate
              </label>
            )}
          </div>

          {question.autoAction && hasOptions && (
            <div className="grid gap-3 rounded-lg bg-[var(--surface-2)] p-3 sm:grid-cols-2">
              <Field label="Prioritate implicită a acțiunii">
                <select
                  value={question.autoActionPriority ?? "MEDIUM"}
                  onChange={(e) =>
                    onChange({ autoActionPriority: e.target.value as ActionPriority })
                  }
                  className={inputClass}
                >
                  {ACTION_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {ACTION_PRIORITY_LABEL[p]}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Responsabil pentru acest punct"
                hint="Dacă punctul pică la audit, acțiunea corectivă îi este alocată automat și primește notificare."
              >
                <select
                  value={question.defaultAssigneeId ?? ""}
                  onChange={(e) =>
                    onChange({ defaultAssigneeId: e.target.value || undefined })
                  }
                  className={inputClass}
                >
                  <option value="">Se alege la inspecție</option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}

          {(question.type === "number" || question.type === "slider") && (
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Minim">
                <input
                  type="number"
                  value={question.min ?? ""}
                  onChange={(e) =>
                    onChange({ min: e.target.value === "" ? undefined : Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Maxim">
                <input
                  type="number"
                  value={question.max ?? ""}
                  onChange={(e) =>
                    onChange({ max: e.target.value === "" ? undefined : Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Pas">
                <input
                  type="number"
                  value={question.step ?? ""}
                  onChange={(e) =>
                    onChange({ step: e.target.value === "" ? undefined : Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Unitate">
                <input
                  value={question.unit ?? ""}
                  onChange={(e) => onChange({ unit: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
          )}

          {hasOptions && (
            <OptionsEditor
              options={question.options ?? []}
              scoringEnabled={scoringEnabled}
              onChange={(options) => onChange({ options })}
            />
          )}

          <ConditionEditor
            label="Afișează această întrebare doar când"
            questions={availableConditions}
            whenQuestionId={question.whenQuestionId}
            whenValues={question.whenValues}
            onChange={(patch) => onChange(patch)}
          />
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ options

function OptionsEditor({
  options,
  scoringEnabled,
  onChange,
}: {
  options: QuestionOption[];
  scoringEnabled: boolean;
  onChange: (options: QuestionOption[]) => void;
}) {
  function update(id: string, patch: Partial<QuestionOption>) {
    onChange(options.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Variante de răspuns</p>
      <div className="space-y-2">
        {options.map((o) => (
          <div
            key={o.id}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border)] p-2"
          >
            <input
              value={o.label}
              onChange={(e) => update(o.id, { label: e.target.value })}
              placeholder="Etichetă"
              aria-label="Eticheta variantei"
              className={`${inputClass} min-w-[120px] flex-1`}
            />
            {scoringEnabled && (
              <input
                type="number"
                value={o.score ?? ""}
                onChange={(e) =>
                  update(o.id, {
                    score: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
                placeholder="pct"
                aria-label="Punctajul variantei"
                className={`${inputClass} w-20`}
              />
            )}
            <label className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={o.isFailure ?? false}
                onChange={(e) =>
                  update(o.id, { isFailure: e.target.checked, isNA: false })
                }
                className="h-4 w-4"
              />
              Pică
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={o.isNA ?? false}
                onChange={(e) => update(o.id, { isNA: e.target.checked, isFailure: false })}
                className="h-4 w-4"
              />
              N/A
            </label>
            <button
              onClick={() => onChange(options.filter((x) => x.id !== o.id))}
              aria-label="Șterge varianta"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-500/10"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <Button
        size="sm"
        className="mt-2"
        onClick={() => onChange([...options, { id: uid("o"), label: "Variantă nouă" }])}
      >
        <Plus size={14} /> Adaugă variantă
      </Button>
      {scoringEnabled && (
        <p className="muted mt-1.5 text-xs">
          Varianta cu punctajul cel mai mare stabilește maximul întrebării.
          Variantele marcate N/A scot întrebarea complet din calculul scorului.
        </p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ logic

function ConditionEditor({
  label,
  questions,
  whenQuestionId,
  whenValues,
  onChange,
}: {
  label: string;
  questions: (Question & { sectionTitle?: string })[];
  whenQuestionId?: string;
  whenValues?: string[];
  onChange: (patch: { whenQuestionId?: string; whenValues?: string[] }) => void;
}) {
  const trigger = questions.find((q) => q.id === whenQuestionId);

  return (
    <div className="rounded-lg bg-[var(--surface-2)] p-3">
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        <select
          value={whenQuestionId ?? ""}
          onChange={(e) =>
            onChange({
              whenQuestionId: e.target.value || undefined,
              whenValues: e.target.value ? [] : undefined,
            })
          }
          aria-label="Întrebarea declanșatoare"
          className={`${inputClass} min-w-0 flex-1`}
        >
          <option value="">Afișează întotdeauna</option>
          {questions.map((q) => (
            <option key={q.id} value={q.id}>
              {q.sectionTitle ? `${q.sectionTitle} — ` : ""}
              {q.text.slice(0, 60)}
            </option>
          ))}
        </select>
      </div>

      {trigger && (
        <div className="mt-2 flex flex-wrap gap-2">
          {(trigger.options ?? []).map((o) => {
            const on = whenValues?.includes(o.id) ?? false;
            return (
              <button
                key={o.id}
                onClick={() =>
                  onChange({
                    whenQuestionId,
                    whenValues: on
                      ? (whenValues ?? []).filter((v) => v !== o.id)
                      : [...(whenValues ?? []), o.id],
                  })
                }
                aria-pressed={on}
                className={`min-h-[38px] rounded-lg border px-3 text-sm ${
                  on
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                {o.label}
              </button>
            );
          })}
          {(whenValues?.length ?? 0) === 0 && (
            <p className="muted w-full text-xs">
              Alege cel puțin un răspuns, altfel acest element nu va apărea niciodată.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ helpers

function defaultOptions(): QuestionOption[] {
  return [
    { id: uid("o"), label: "Da", score: 1, color: "green" },
    { id: uid("o"), label: "Nu", score: 0, isFailure: true, color: "red" },
    { id: uid("o"), label: "N/A", isNA: true, color: "slate" },
  ];
}

function newQuestion(): Question {
  return {
    id: uid("q"),
    text: "",
    type: "yesno",
    required: true,
    allowNotes: true,
    allowPhotos: true,
    autoAction: true,
    autoActionPriority: "MEDIUM",
    options: defaultOptions(),
  };
}
