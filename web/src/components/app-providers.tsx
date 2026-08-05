"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { db, readBootstrap, requestPersistentStorage, saveBootstrap } from "@/lib/offline/db";
import { startSyncEngine, subscribeSync, type SyncState } from "@/lib/offline/sync";
import type { BootstrapPayload } from "@/lib/types";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  username: string;
  role: string;
  avatarColor: string;
  mustChangePassword: boolean;
  orgName: string;
  orgLogo: string;
}

interface AppContextValue {
  user: SessionUser | null;
  bootstrap: BootstrapPayload | null;
  /** True once we have a bootstrap payload from network or cache. */
  ready: boolean;
  /** True when bootstrap came from the device cache rather than the network. */
  fromCache: boolean;
  sync: SyncState;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}

export function AppProviders({
  initialUser,
  children,
}: {
  initialUser: SessionUser | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [bootstrap, setBootstrap] = useState<BootstrapPayload | null>(null);
  const [ready, setReady] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [sync, setSync] = useState<SyncState>({
    online: true,
    running: false,
    pending: 0,
    failed: 0,
    lastSyncAt: null,
    lastError: null,
  });

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) throw new Error(`bootstrap ${res.status}`);
      const payload = (await res.json()) as BootstrapPayload;
      await saveBootstrap(payload);
      setBootstrap(payload);
      setFromCache(false);
    } catch {
      // Offline (or the server is down) — fall back to the last good copy so
      // the inspector can still start work.
      const cached = await readBootstrap();
      if (cached) {
        setBootstrap(cached);
        setFromCache(true);
      }
    } finally {
      setReady(true);
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    // Clear cached org data so the next person to sign in on this device does
    // not briefly see the previous user's lists.
    try {
      await db().mirror.clear();
      await db().cache.clear();
    } catch {
      /* nothing cached yet */
    }
    window.location.href = "/login";
  }, []);

  useEffect(() => {
    // Nothing to fetch or sync until someone is signed in.
    if (!initialUser) {
      setReady(true);
      return;
    }
    void refresh();
    void requestPersistentStorage();
    startSyncEngine();
    const unsub = subscribeSync(setSync);
    return () => {
      unsub();
    };
  }, [refresh, initialUser]);

  // Register the service worker once the page is interactive.
  //
  // Production only. In dev the SW serves `_next/static` cache-first, which
  // pins stale chunks across rebuilds and produces "impossible" bugs where the
  // browser runs code that no longer exists. Any SW left over from a previous
  // production build is torn down here too.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => void r.unregister()))
        .catch(() => undefined);
      return;
    }

    const onLoad = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // Keep the in-memory user in sync when the cookie changes elsewhere.
  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  const value = useMemo(
    () => ({ user, bootstrap, ready, fromCache, sync, refresh, logout }),
    [user, bootstrap, ready, fromCache, sync, refresh, logout],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
