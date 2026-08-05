"use client";

import { Search as SearchIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActionPriority, ActionStatus } from "@/lib/types";
import { ACTION_PRIORITY_LABEL, ACTION_STATUS_LABEL } from "@/lib/types";

// ------------------------------------------------------------------ button

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  block?: boolean;
};

export function Button({
  variant = "secondary",
  size = "md",
  block,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" && "min-h-[40px] px-3 text-sm",
        size === "md" && "min-h-[48px] px-4 text-[15px]",
        size === "lg" && "min-h-[56px] px-5 text-base",
        block && "w-full",
        variant === "primary" &&
          "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900",
        variant === "secondary" &&
          "border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]",
        variant === "ghost" && "hover:bg-[var(--surface-2)]",
        variant === "danger" && "bg-rose-600 text-white hover:bg-rose-700",
        variant === "success" && "bg-emerald-600 text-white hover:bg-emerald-700",
        className,
      )}
    />
  );
}

// ------------------------------------------------------------------ card

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("card", className)} />;
}

// ------------------------------------------------------------------ badges

export type BadgeTone = "slate" | "green" | "red" | "amber" | "blue" | "violet";

export function Badge({
  tone = "slate",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    slate: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
    green: "bg-emerald-500/14 text-emerald-700 dark:text-emerald-300",
    red: "bg-rose-500/14 text-rose-700 dark:text-rose-300",
    amber: "bg-amber-500/16 text-amber-700 dark:text-amber-300",
    blue: "bg-sky-500/14 text-sky-700 dark:text-sky-300",
    violet: "bg-violet-500/14 text-violet-700 dark:text-violet-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const PRIORITY_TONE: Record<ActionPriority, BadgeTone> = {
  LOW: "slate",
  MEDIUM: "blue",
  HIGH: "amber",
  CRITICAL: "red",
};

export function PriorityBadge({ priority }: { priority: string }) {
  const p = priority as ActionPriority;
  return (
    <Badge tone={PRIORITY_TONE[p] ?? "slate"}>
      {p === "CRITICAL" && "🔴 "}
      {ACTION_PRIORITY_LABEL[p] ?? priority}
    </Badge>
  );
}

const STATUS_TONE: Record<ActionStatus, BadgeTone> = {
  OPEN: "amber",
  IN_PROGRESS: "blue",
  COMPLETED: "violet",
  VERIFIED: "green",
  REJECTED: "red",
};

export function StatusBadge({ status }: { status: string }) {
  const s = status as ActionStatus;
  return <Badge tone={STATUS_TONE[s] ?? "slate"}>{ACTION_STATUS_LABEL[s] ?? status}</Badge>;
}

// ------------------------------------------------------------------ score

export function ScorePill({
  percent,
  passed,
  size = "md",
}: {
  percent: number | null;
  passed?: boolean | null;
  size?: "sm" | "md" | "lg";
}) {
  if (percent === null || percent === undefined) {
    return <span className="muted text-sm">Fără punctaj</span>;
  }
  const tone =
    passed === false
      ? "bg-rose-500/14 text-rose-700 dark:text-rose-300"
      : percent >= 90
        ? "bg-emerald-500/14 text-emerald-700 dark:text-emerald-300"
        : "bg-amber-500/16 text-amber-700 dark:text-amber-300";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg font-semibold tabular-nums",
        size === "sm" && "px-2 py-0.5 text-xs",
        size === "md" && "px-2.5 py-1 text-sm",
        size === "lg" && "px-3 py-1.5 text-lg",
        tone,
      )}
    >
      {percent.toFixed(0)}%
    </span>
  );
}

// ------------------------------------------------------------------ misc

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[var(--border)] px-6 py-12 text-center">
      {icon && <div className="muted">{icon}</div>}
      <div>
        <p className="font-semibold">{title}</p>
        {body && <p className="muted mt-1 text-sm">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionHeading({
  title,
  hint,
  right,
}: {
  title: string;
  hint?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {hint && <p className="muted text-sm">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

export function Avatar({
  name,
  color,
  size = 32,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{
        width: size,
        height: size,
        background: color ?? "#0f766e",
        fontSize: size * 0.4,
      }}
    >
      {letters}
    </span>
  );
}

export function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      {children}
      {hint && <span className="muted mt-1 block text-xs">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 min-h-[48px] outline-none focus:border-brand-500";

/**
 * Shared search box. Five lists needed the same icon/clear/label plumbing, so it
 * lives here rather than being re-typed each time. Matching is done by
 * `matchesQuery` in lib/utils, which folds diacritics.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = "Caută",
  label,
  className,
  autoFocus,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  autoFocus?: boolean;
}) {
  return (
    <div className={cn("relative", className)}>
      <SearchIcon
        size={16}
        className="muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        autoFocus={autoFocus}
        // Suppress the WebKit clear affordance; we render our own 48px target.
        className={cn(
          inputClass,
          "pl-9 pr-11 [&::-webkit-search-cancel-button]:appearance-none",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Șterge căutarea"
          className="muted absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg hover:bg-[var(--surface-2)]"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

/** Standard "showing N of M" line so empty/filtered states read consistently. */
export function ResultCount({
  shown,
  total,
  noun,
  nounPlural,
}: {
  shown: number;
  total: number;
  noun: string;
  nounPlural: string;
}) {
  return (
    <p className="muted text-sm">
      {shown === total
        ? `${total} ${total === 1 ? noun : nounPlural}`
        : `${shown} din ${total} ${nounPlural}`}
    </p>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className,
      )}
      aria-hidden
    />
  );
}
