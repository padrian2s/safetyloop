"use client";

import { useState } from "react";
import { AlertTriangle, CloudOff, RefreshCw, UploadCloud } from "lucide-react";
import { useApp } from "./app-providers";
import { syncNow } from "@/lib/offline/sync";
import { Spinner } from "./ui";

/**
 * Connectivity and sync state are always visible (PRD §7.5). Silence is the
 * failure mode we are designing against: an inspector must never be left
 * guessing whether their work left the device.
 */
export function SyncBanner() {
  const { sync, fromCache } = useApp();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      await syncNow({ includeFailed: true });
    } finally {
      setRetrying(false);
    }
  };

  if (sync.failed > 0) {
    return (
      <Bar tone="red">
        <AlertTriangle size={16} aria-hidden />
        <span className="flex-1">
          {sync.failed}{" "}
          {sync.failed === 1 ? "inspecție nu s-a sincronizat" : "inspecții nu s-au sincronizat"}{" "}
          — sunt în continuare salvate pe acest dispozitiv
        </span>
        <RetryButton onClick={retry} busy={retrying} label="Reîncearcă" />
      </Bar>
    );
  }

  if (!sync.online) {
    return (
      <Bar tone="slate">
        <CloudOff size={16} aria-hidden />
        <span className="flex-1">
          Fără conexiune — poți continua inspecția. Datele se sincronizează automat
          când revine semnalul.
        </span>
        {sync.pending > 0 && (
          <span className="font-semibold">{sync.pending} în așteptare</span>
        )}
      </Bar>
    );
  }

  if (sync.pending > 0 || sync.running) {
    return (
      <Bar tone="blue">
        {sync.running ? <Spinner /> : <UploadCloud size={16} aria-hidden />}
        <span className="flex-1">
          {sync.running
            ? "Se sincronizează…"
            : `${sync.pending} ${sync.pending === 1 ? "inspecție așteaptă" : "inspecții așteaptă"} sincronizarea`}
        </span>
        {!sync.running && (
          <RetryButton onClick={retry} busy={retrying} label="Sincronizează" />
        )}
      </Bar>
    );
  }

  if (fromCache) {
    return (
      <Bar tone="slate">
        <CloudOff size={16} aria-hidden />
        <span className="flex-1">
          Se afișează date memorate local — reconectează-te pentru actualizare.
        </span>
      </Bar>
    );
  }

  return null;
}

function Bar({
  tone,
  children,
}: {
  tone: "red" | "blue" | "slate";
  children: React.ReactNode;
}) {
  const tones = {
    red: "bg-rose-600 text-white",
    blue: "bg-sky-600 text-white",
    slate: "bg-slate-700 text-white",
  };
  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print flex items-center gap-2.5 px-4 py-2 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  );
}

function RetryButton({
  onClick,
  busy,
  label,
}: {
  onClick: () => void;
  busy: boolean;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-white/20 px-2.5 text-xs font-semibold hover:bg-white/30 disabled:opacity-60"
    >
      {busy ? <Spinner /> : <RefreshCw size={13} aria-hidden />}
      {label}
    </button>
  );
}
