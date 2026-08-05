import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function uid(prefix = ""): string {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return prefix ? `${prefix}_${id}` : id;
}

/** Aplicația este livrată în română; datele și numerele urmează locale ro-RO. */
export const LOCALE = "ro-RO";

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function relativeTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (Math.abs(mins) < 1) return "chiar acum";
  if (Math.abs(mins) < 60) return `acum ${mins} min`;
  const hours = Math.round(mins / 60);
  if (Math.abs(hours) < 24) return `acum ${hours} h`;
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return `acum ${days} z`;
  return formatDate(date);
}

/** Days until a due date. Negative means overdue. */
export function daysUntil(d: Date | string | null | undefined): number | null {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - start.getTime()) / 86400000);
}

export function dueLabel(d: Date | string | null | undefined): {
  text: string;
  tone: "overdue" | "today" | "soon" | "later" | "none";
} {
  const days = daysUntil(d);
  if (days === null) return { text: "Fără termen", tone: "none" };
  if (days < 0) {
    const n = Math.abs(days);
    return { text: `Depășit cu ${n} ${n === 1 ? "zi" : "zile"}`, tone: "overdue" };
  }
  if (days === 0) return { text: "Termen azi", tone: "today" };
  if (days <= 3)
    return { text: `Termen în ${days} ${days === 1 ? "zi" : "zile"}`, tone: "soon" };
  return { text: `Termen ${formatDate(d)}`, tone: "later" };
}

/**
 * Fold a string for searching: lowercase, strip diacritics, collapse whitespace.
 * Romanian users routinely type without diacritics ("santier", "actiune"), so a
 * literal match would hide most of their own data from them.
 */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // combining marks: ă â î ș ț
    // ş/ţ (cedilla) are distinct codepoints from ș/ț (comma-below) and survive
    // NFD intact. Romanian text in the wild contains both — map them explicitly.
    .replace(/[şŞ]/g, "s")
    .replace(/[ţŢ]/g, "t")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A term matches if it is a substring, or if trimming its inflectional tail is.
 *
 * Romanian inflects heavily: someone searching "stingator" expects to find
 * "stingătoare", and "bucatarie" to find "Bucătăria". Plain substring matching
 * fails both because the endings diverge. Shaving up to two trailing characters
 * off longer terms covers the common cases without a real stemmer.
 *
 * Only terms of 6+ characters are trimmed — shortening "nu" or "apa" would
 * match almost anything.
 */
function termMatches(haystack: string, term: string): boolean {
  if (haystack.includes(term)) return true;
  if (term.length >= 6 && haystack.includes(term.slice(0, -1))) return true;
  if (term.length >= 7 && haystack.includes(term.slice(0, -2))) return true;
  return false;
}

/**
 * Every whitespace-separated term must appear somewhere in the record. Typing
 * "riverside critic" finds critical actions at Riverside regardless of field
 * order — closer to how people actually search than a single substring test.
 */
export function matchesQuery(
  query: string,
  ...fields: (string | null | undefined)[]
): boolean {
  const terms = normalizeText(query).split(" ").filter(Boolean);
  if (!terms.length) return true;
  const haystack = normalizeText(fields.filter(Boolean).join(" "));
  return terms.every((term) => termMatches(haystack, term));
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Downscale and re-encode an image before it ever touches storage.
 * Media is the dominant cost driver (PRD §9.2) and full-res phone photos are
 * ~4MB each; this brings them to roughly 150-350KB.
 */
export async function compressImage(
  file: File | Blob,
  maxEdge = 1440,
  quality = 0.72,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  return { dataUrl: canvas.toDataURL("image/jpeg", quality), width, height };
}

export function approximateBytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.round((base64.length * 3) / 4);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function scoreTone(percent: number, threshold = 80) {
  if (percent >= threshold) return "good";
  if (percent >= threshold - 15) return "warn";
  return "bad";
}
