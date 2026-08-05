// Shared domain types. The template body is the heart of the product: it is
// authored in the builder, frozen into a TemplateVersion, and replayed by the
// capture screen and the report renderer.

export type QuestionType =
  | "yesno"
  | "choice"
  | "multichoice"
  | "text"
  | "number"
  | "date"
  | "slider"
  | "checkbox"
  | "signature"
  | "photo"
  | "location"
  | "person"
  | "site";

export interface QuestionOption {
  id: string;
  label: string;
  /** Points awarded when chosen. Ignored when scoring is disabled. */
  score?: number;
  /** Selecting this option marks the response failed and can auto-raise an action. */
  isFailure?: boolean;
  /** Excludes the question from the score denominator (N/A). */
  isNA?: boolean;
  color?: "green" | "red" | "amber" | "slate";
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  required?: boolean;
  allowNotes?: boolean;
  allowPhotos?: boolean;
  helpText?: string;
  options?: QuestionOption[];
  /** Section-relative weight used when scoring. Defaults to 1. */
  weight?: number;
  /** Auto-raise a corrective action when the response fails. */
  autoAction?: boolean;
  autoActionPriority?: ActionPriority;
  /**
   * Person accountable for this checklist line. When the item fails an audit,
   * the auto-raised corrective action is assigned to them and they are notified
   * — without anyone having to chase it manually.
   */
  defaultAssigneeId?: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  placeholder?: string;
  /** Show this question only when `whenQuestionId` holds one of `whenValues`. */
  whenQuestionId?: string;
  whenValues?: string[];
}

export interface Section {
  id: string;
  title: string;
  description?: string;
  questions: Question[];
  whenQuestionId?: string;
  whenValues?: string[];
}

export interface ScoringConfig {
  enabled: boolean;
  /** Percentage at or above which the inspection passes. */
  passThreshold: number;
}

export interface TemplateBody {
  sections: Section[];
  scoring: ScoringConfig;
  /** Signature blocks collected at the end of the inspection. */
  signatures: { id: string; role: string; required: boolean }[];
}

export type ActionPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ActionStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "VERIFIED"
  | "REJECTED";

export const ACTION_PRIORITIES: ActionPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
];

export const ACTION_STATUS_FLOW: Record<ActionStatus, ActionStatus[]> = {
  OPEN: ["IN_PROGRESS", "COMPLETED"],
  IN_PROGRESS: ["COMPLETED", "OPEN"],
  COMPLETED: ["VERIFIED", "REJECTED"],
  REJECTED: ["IN_PROGRESS"],
  VERIFIED: [],
};

export const ACTION_STATUS_LABEL: Record<ActionStatus, string> = {
  OPEN: "Deschisă",
  IN_PROGRESS: "În lucru",
  COMPLETED: "Finalizată",
  VERIFIED: "Verificată și închisă",
  REJECTED: "Respinsă",
};

export const ACTION_PRIORITY_LABEL: Record<ActionPriority, string> = {
  LOW: "Scăzută",
  MEDIUM: "Medie",
  HIGH: "Ridicată",
  CRITICAL: "Critică",
};

// ------------------------------------------------------------------ roles

export type Role = "ADMIN" | "EXPERT" | "USER";

export const ROLES: Role[] = ["ADMIN", "EXPERT", "USER"];

export const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrator",
  EXPERT: "Expert",
  USER: "Utilizator",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  ADMIN:
    "Acces complet, inclusiv gestionarea conturilor și a șabloanelor.",
  EXPERT:
    "Creează șabloane, vede panoul de control și verifică acțiunile corective.",
  USER: "Efectuează inspecții și rezolvă acțiunile proprii.",
};

export function roleLabel(role: string): string {
  return ROLE_LABEL[role] ?? role;
}

/**
 * Single source of truth for what each role may do. Both the UI (to hide
 * controls) and every API route (to actually enforce it) read from here —
 * hiding a button is not access control, so the server always re-checks.
 */
export const can = {
  /** Create, edit, deactivate accounts and reset passwords. */
  manageUsers: (role: string) => role === "ADMIN",
  /** Author and version checklist templates. */
  manageTemplates: (role: string) => role === "ADMIN" || role === "EXPERT",
  /** See org-wide analytics. */
  viewDashboard: (role: string) => role === "ADMIN" || role === "EXPERT",
  /** Close out an action someone else marked complete. */
  verifyActions: (role: string) => role === "ADMIN" || role === "EXPERT",
  /** Export the full response dataset. */
  exportData: (role: string) => role === "ADMIN" || role === "EXPERT",
  /** Run inspections — everyone. */
  inspect: (_role: string) => true,
} as const;

// ------------------------------------------------------------------ capture

/** One answer held in the offline draft. `value` shape depends on question type. */
export interface DraftAnswer {
  questionId: string;
  value: unknown;
  notes?: string;
  /** Base64 data URLs, already compressed. */
  photos?: string[];
  /** Set when the inspector raised an action from this question. */
  action?: DraftAction | null;
}

export interface DraftAction {
  title: string;
  description: string;
  priority: ActionPriority;
  assigneeId?: string;
  dueDate?: string;
  photos?: string[];
}

export type DraftSyncState = "draft" | "pending" | "syncing" | "synced" | "failed";

export interface InspectionDraft {
  /** Client-generated UUID — becomes the server-side Inspection id. */
  id: string;
  templateId: string;
  templateVersionId: string;
  templateTitle: string;
  templateCategory: string;
  /** Frozen copy of the template body, so the draft is answerable fully offline. */
  body: TemplateBody;
  siteId?: string;
  siteName: string;
  inspectorId: string;
  inspectorName: string;
  startedAt: string;
  updatedAt: string;
  answers: Record<string, DraftAnswer>;
  signatures: Record<string, { signerName: string; dataUrl: string }>;
  latitude?: number;
  longitude?: number;
  syncState: DraftSyncState;
  syncError?: string;
  submittedAt?: string;
  attempts: number;
}

// ------------------------------------------------------------------ bootstrap

export interface BootstrapPayload {
  org: { id: string; name: string; logoText: string; primaryColor: string };
  users: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatarColor: string;
  }[];
  sites: { id: string; name: string; code: string | null; parentId: string | null }[];
  templates: {
    id: string;
    title: string;
    description: string;
    category: string;
    icon: string;
    versionId: string;
    version: number;
    body: TemplateBody;
    updatedAt: string;
  }[];
  fetchedAt: string;
}
