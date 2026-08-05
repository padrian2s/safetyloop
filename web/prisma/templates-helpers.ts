// Helperele partajate de toate fișierele de șabloane.
//
// Modul separat și FĂRĂ importuri din fișierele de domeniu: dacă ar importa
// înapoi, s-ar forma un ciclu, iar `counter` / `CHOICE_TYPES` ar fi citite din
// TDZ la inițializare — exact eroarea pe care o repară această separare.

import type {
  Question,
  QuestionOption,
  Section,
  TemplateBody,
} from "../src/lib/types";

export interface SeedTemplate {
  title: string;
  description: string;
  category: string;
  icon: string;
  body: TemplateBody;
}

export const PASS: QuestionOption = {
  id: "yes",
  label: "Da",
  score: 1,
  color: "green",
};
export const FAIL: QuestionOption = {
  id: "no",
  label: "Nu",
  score: 0,
  isFailure: true,
  color: "red",
};
export const NA: QuestionOption = { id: "na", label: "N/A", isNA: true, color: "slate" };

/** Da / Nu / N-A, unde „Nu” este neconformitate și generează automat o acțiune. */
export const yesNoNa: QuestionOption[] = [PASS, FAIL, NA];

let counter = 0;
function nextId(prefix: string) {
  counter += 1;
  return `${prefix}${counter}`;
}

const CHOICE_TYPES = new Set(["yesno", "choice", "multichoice"]);

/**
 * Question factory. Choice-style questions get the Yes/No/N-A option set and
 * auto-action behaviour by default; every other type must not carry options at
 * all — a number question with stray option ids renders its answer as a label
 * lookup rather than a number.
 */
export function q(text: string, extra: Partial<Question> = {}): Question {
  const type = extra.type ?? "yesno";
  const isChoice = CHOICE_TYPES.has(type);

  const question: Question = {
    id: nextId("q"),
    text,
    type,
    required: true,
    allowNotes: true,
    allowPhotos: true,
    ...(isChoice
      ? { options: yesNoNa, autoAction: true, autoActionPriority: "MEDIUM" as const }
      : {}),
    ...extra,
  };

  if (!isChoice) {
    delete question.options;
    delete question.autoActionPriority;
    question.autoAction = false;
  }
  return question;
}

export function section(
  title: string,
  questions: Question[],
  extra: Partial<Section> = {},
): Section {
  return { id: nextId("s"), title, questions, ...extra };
}

/** Template body helper. Exported so the per-domain files can reuse it. */
export function tbody(
  sections: Section[],
  opts: { scoring?: boolean; threshold?: number; signatures?: string[] } = {},
): TemplateBody {
  return {
    sections,
    scoring: { enabled: opts.scoring ?? true, passThreshold: opts.threshold ?? 80 },
    signatures: (opts.signatures ?? ["Inspector"]).map((role) => ({
      id: nextId("sig"),
      role,
      required: role === "Inspector",
    })),
  };
}

export interface SeedTemplate {
  title: string;
  description: string;
  category: string;
  icon: string;
  body: TemplateBody;
}
