"use client";

import type { InspectionDraft } from "../types";
import { db, deleteDraft, putDraft, saveBootstrap, saveMirror } from "./db";

/**
 * Sync queue.
 *
 * Design rules (PRD §7.5, §9.2):
 *  1. A local draft is deleted ONLY after the server returns 2xx for it.
 *  2. Submitting is idempotent — the draft's client-generated UUID is the
 *     server-side primary key, so a retried POST upserts rather than duplicates.
 *  3. Failure is loud. A failed draft stays in the list with a visible error and
 *     a manual retry; it is never dropped silently.
 *  4. Sync is triggered in the foreground (app open, online event, manual) rather
 *     than relying on the Background Sync API, which iOS Safari does not support.
 */

type Listener = (state: SyncState) => void;

export interface SyncState {
  online: boolean;
  running: boolean;
  pending: number;
  failed: number;
  lastSyncAt: string | null;
  lastError: string | null;
}

let state: SyncState = {
  online: typeof navigator === "undefined" ? true : navigator.onLine,
  running: false,
  pending: 0,
  failed: 0,
  lastSyncAt: null,
  lastError: null,
};

const listeners = new Set<Listener>();

export function subscribeSync(fn: Listener): () => void {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

function emit(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function getSyncState(): SyncState {
  return state;
}

async function refreshCounts() {
  const drafts = await db().drafts.toArray();
  emit({
    pending: drafts.filter((d) => d.syncState === "pending" || d.syncState === "syncing")
      .length,
    failed: drafts.filter((d) => d.syncState === "failed").length,
  });
}

/** Push one submitted draft to the server. Returns true when acknowledged. */
async function pushDraft(draft: InspectionDraft): Promise<boolean> {
  await putDraft({ ...draft, syncState: "syncing" });
  try {
    const res = await fetch("/api/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      // 4xx means the payload will never be accepted as-is; keep it but stop
      // retrying automatically so the user sees a real error instead of a loop.
      await putDraft({
        ...draft,
        syncState: "failed",
        syncError: `${res.status}: ${text.slice(0, 300)}`,
        attempts: draft.attempts + 1,
      });
      return false;
    }

    // Acknowledged — only now is it safe to drop the local copy.
    await deleteDraft(draft.id);
    return true;
  } catch (err) {
    await putDraft({
      ...draft,
      syncState: "pending",
      syncError: err instanceof Error ? err.message : "Network error",
      attempts: draft.attempts + 1,
    });
    return false;
  }
}

let inFlight: Promise<void> | null = null;

export async function syncNow(opts: { includeFailed?: boolean } = {}): Promise<void> {
  if (inFlight) return inFlight;

  inFlight = (async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      emit({ online: false });
      await refreshCounts();
      return;
    }

    emit({ running: true, lastError: null });
    try {
      const all = await db().drafts.toArray();
      const queue = all.filter(
        (d) =>
          d.syncState === "pending" ||
          d.syncState === "syncing" ||
          (opts.includeFailed && d.syncState === "failed"),
      );

      let lastError: string | null = null;
      for (const draft of queue) {
        const ok = await pushDraft(draft);
        if (!ok) {
          const updated = await db().drafts.get(draft.id);
          lastError = updated?.syncError ?? "Sync failed";
        }
      }

      await pullServerData();
      emit({ lastSyncAt: new Date().toISOString(), lastError });
    } catch (err) {
      emit({ lastError: err instanceof Error ? err.message : "Sync failed" });
    } finally {
      emit({ running: false });
      await refreshCounts();
    }
  })();

  try {
    await inFlight;
  } finally {
    inFlight = null;
  }
}

/** Refresh the read-only mirrors so lists and pickers work offline. */
export async function pullServerData(): Promise<void> {
  const [bootstrapRes, inspectionsRes, actionsRes, notificationsRes] =
    await Promise.all([
      fetch("/api/bootstrap"),
      fetch("/api/inspections?limit=50"),
      fetch("/api/actions?limit=100"),
      fetch("/api/notifications?limit=100"),
    ]);

  if (bootstrapRes.ok) await saveBootstrap(await bootstrapRes.json());
  if (inspectionsRes.ok) await saveMirror("inspections", await inspectionsRes.json());
  if (actionsRes.ok) await saveMirror("actions", await actionsRes.json());
  if (notificationsRes.ok)
    await saveMirror("notifications", await notificationsRes.json());
}

/** Mark a draft ready to leave the device and kick the queue. */
export async function submitDraft(draft: InspectionDraft): Promise<void> {
  await putDraft({
    ...draft,
    syncState: "pending",
    submittedAt: new Date().toISOString(),
    syncError: undefined,
  });
  await refreshCounts();
  void syncNow();
}

let started = false;

export function startSyncEngine() {
  if (started || typeof window === "undefined") return;
  started = true;

  const goOnline = () => {
    emit({ online: true });
    void syncNow();
  };
  const goOffline = () => emit({ online: false });

  window.addEventListener("online", goOnline);
  window.addEventListener("offline", goOffline);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && navigator.onLine) void syncNow();
  });

  // Periodic foreground retry — covers flaky connections where the `online`
  // event fires before the network is genuinely usable.
  window.setInterval(() => {
    if (navigator.onLine && state.pending > 0) void syncNow();
  }, 30_000);

  void refreshCounts();
  void syncNow();
}
