"use client";

import Dexie, { type Table } from "dexie";
import type { BootstrapPayload, InspectionDraft } from "../types";

/**
 * The device database is the source of truth while capturing.
 * Nothing is deleted locally until the server has acknowledged the sync
 * (see sync.ts) — that rule is what makes "never lose an inspection" true.
 */
export interface CacheRow {
  key: string;
  value: unknown;
  updatedAt: string;
}

/** Read-only mirror of server data so lists render offline. */
export interface MirrorRow {
  key: string; // e.g. "inspections", "actions"
  value: unknown;
  updatedAt: string;
}

class SafetyLoopDB extends Dexie {
  drafts!: Table<InspectionDraft, string>;
  cache!: Table<CacheRow, string>;
  mirror!: Table<MirrorRow, string>;

  constructor() {
    super("safetyloop");
    this.version(1).stores({
      drafts: "id, syncState, updatedAt, inspectorId, templateId",
      cache: "key",
      mirror: "key",
    });
  }
}

let _db: SafetyLoopDB | null = null;

export function db(): SafetyLoopDB {
  if (!_db) _db = new SafetyLoopDB();
  return _db;
}

// ------------------------------------------------------------------ bootstrap cache

const BOOTSTRAP_KEY = "bootstrap";

export async function saveBootstrap(payload: BootstrapPayload) {
  await db().cache.put({
    key: BOOTSTRAP_KEY,
    value: payload,
    updatedAt: new Date().toISOString(),
  });
}

export async function readBootstrap(): Promise<BootstrapPayload | null> {
  const row = await db().cache.get(BOOTSTRAP_KEY);
  return (row?.value as BootstrapPayload) ?? null;
}

// ------------------------------------------------------------------ mirrors

export async function saveMirror(key: string, value: unknown) {
  await db().mirror.put({ key, value, updatedAt: new Date().toISOString() });
}

export async function readMirror<T>(key: string): Promise<T | null> {
  const row = await db().mirror.get(key);
  return (row?.value as T) ?? null;
}

// ------------------------------------------------------------------ drafts

export async function putDraft(draft: InspectionDraft) {
  await db().drafts.put({ ...draft, updatedAt: new Date().toISOString() });
}

export async function getDraft(id: string): Promise<InspectionDraft | undefined> {
  return db().drafts.get(id);
}

export async function deleteDraft(id: string) {
  await db().drafts.delete(id);
}

export async function listDrafts(): Promise<InspectionDraft[]> {
  const all = await db().drafts.toArray();
  return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Ask the browser to make storage persistent so the OS will not silently evict
 * unsynced inspections under storage pressure. Best-effort: Safari may decline.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number }> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    return { usage: 0, quota: 0 };
  }
  const est = await navigator.storage.estimate();
  return { usage: est.usage ?? 0, quota: est.quota ?? 0 };
}
