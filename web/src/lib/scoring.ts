import type {
  DraftAnswer,
  Question,
  QuestionOption,
  Section,
  TemplateBody,
} from "./types";

/** Answered options for a question, normalised to an array of option ids. */
function selectedOptionIds(q: Question, value: unknown): string[] {
  if (value === null || value === undefined || value === "") return [];
  if (Array.isArray(value)) return value.map(String);
  return [String(value)];
}

function optionsFor(q: Question, ids: string[]): QuestionOption[] {
  if (!q.options) return [];
  return ids
    .map((id) => q.options!.find((o) => o.id === id))
    .filter((o): o is QuestionOption => Boolean(o));
}

/** True when the question participates in scoring at all. */
export function isScorable(q: Question): boolean {
  return (
    (q.type === "yesno" || q.type === "choice" || q.type === "multichoice") &&
    Array.isArray(q.options) &&
    q.options.some((o) => typeof o.score === "number")
  );
}

export interface ResponseEval {
  answered: boolean;
  isNA: boolean;
  isFailure: boolean;
  score: number | null;
  maxScore: number | null;
  label: string;
}

export function evaluateResponse(q: Question, answer?: DraftAnswer): ResponseEval {
  const value = answer?.value;
  const answered = !isEmpty(value);
  const ids = selectedOptionIds(q, value);
  const opts = optionsFor(q, ids);

  const isNA = opts.some((o) => o.isNA);
  const isFailure = !isNA && opts.some((o) => o.isFailure);

  let score: number | null = null;
  let maxScore: number | null = null;

  if (isScorable(q) && answered && !isNA) {
    const weight = q.weight ?? 1;
    const best = Math.max(...q.options!.map((o) => o.score ?? 0));
    const got = opts.reduce((sum, o) => sum + (o.score ?? 0), 0);
    // Multi-select can exceed the single best option; clamp so a question can
    // never contribute more than its own weight to the total.
    score = Math.min(got, best) * weight;
    maxScore = best * weight;
  }

  return {
    answered,
    isNA,
    isFailure,
    score,
    maxScore,
    label: labelFor(q, value),
  };
}

export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value as object).length === 0;
  return false;
}

/** Human-readable rendering of an answer, used in reports and CSV export. */
export function labelFor(q: Question, value: unknown): string {
  if (isEmpty(value)) return "";
  switch (q.type) {
    case "yesno":
    case "choice":
    case "multichoice": {
      const ids = selectedOptionIds(q, value);
      const opts = optionsFor(q, ids);
      return opts.length ? opts.map((o) => o.label).join(", ") : String(value);
    }
    case "checkbox":
      return value ? "Bifat" : "Nebifat";
    case "number":
      return q.unit ? `${value} ${q.unit}` : String(value);
    case "slider":
      return q.unit ? `${value} ${q.unit}` : String(value);
    case "date":
      return String(value);
    case "location": {
      const v = value as { lat?: number; lng?: number };
      return v?.lat != null ? `${v.lat.toFixed(5)}, ${v.lng?.toFixed(5)}` : "";
    }
    case "photo":
      return Array.isArray(value)
        ? `${value.length} ${value.length === 1 ? "fotografie" : "fotografii"}`
        : "";
    default:
      return String(value);
  }
}

/**
 * Conditional logic. A question or section is visible when its trigger question
 * currently holds one of the listed values. Missing trigger => always visible.
 */
export function isVisible(
  node: { whenQuestionId?: string; whenValues?: string[] },
  answers: Record<string, DraftAnswer>,
): boolean {
  if (!node.whenQuestionId || !node.whenValues?.length) return true;
  const value = answers[node.whenQuestionId]?.value;
  if (isEmpty(value)) return false;
  const ids = Array.isArray(value) ? value.map(String) : [String(value)];
  return ids.some((id) => node.whenValues!.includes(id));
}

export function visibleSections(
  body: TemplateBody,
  answers: Record<string, DraftAnswer>,
): Section[] {
  return body.sections.filter((s) => isVisible(s, answers));
}

export function visibleQuestions(
  section: Section,
  answers: Record<string, DraftAnswer>,
): Question[] {
  return section.questions.filter((q) => isVisible(q, answers));
}

export interface InspectionScore {
  score: number;
  maxScore: number;
  percent: number;
  passed: boolean;
  failedCount: number;
  answeredCount: number;
  totalCount: number;
  requiredMissing: { section: Section; question: Question }[];
}

export function scoreInspection(
  body: TemplateBody,
  answers: Record<string, DraftAnswer>,
): InspectionScore {
  let score = 0;
  let maxScore = 0;
  let failedCount = 0;
  let answeredCount = 0;
  let totalCount = 0;
  const requiredMissing: { section: Section; question: Question }[] = [];

  for (const section of visibleSections(body, answers)) {
    for (const q of visibleQuestions(section, answers)) {
      totalCount += 1;
      const evalResult = evaluateResponse(q, answers[q.id]);
      if (evalResult.answered) answeredCount += 1;
      if (evalResult.isFailure) failedCount += 1;
      if (q.required && !evalResult.answered) {
        requiredMissing.push({ section, question: q });
      }
      if (evalResult.score !== null && evalResult.maxScore !== null) {
        score += evalResult.score;
        maxScore += evalResult.maxScore;
      }
    }
  }

  const percent = maxScore > 0 ? (score / maxScore) * 100 : 0;
  return {
    score,
    maxScore,
    percent,
    passed: percent >= (body.scoring.passThreshold ?? 80),
    failedCount,
    answeredCount,
    totalCount,
    requiredMissing,
  };
}
