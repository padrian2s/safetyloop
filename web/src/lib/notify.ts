import { prisma } from "./db";
import type { ActionPriority } from "./types";
import { ACTION_PRIORITY_LABEL } from "./types";

/**
 * Notification dispatch.
 *
 * The in-app channel is the source of truth: a Notification row is always
 * written, so "was the responsible person told?" is answerable from the database
 * even when no external channel is configured. Email and push are best-effort
 * side channels layered on top.
 *
 * Email is deliberately NOT faked. `sendEmail` logs and reports "skipped" unless
 * SMTP is configured, because a notification system that silently pretends to
 * deliver is worse than one that admits it did not — the whole point of this
 * feature is that a failed checklist item reaches a human.
 */

export type NotificationType =
  | "ACTION_ASSIGNED"
  | "ACTION_REASSIGNED"
  | "ACTION_REJECTED"
  | "ACTION_VERIFIED"
  | "ACTION_COMMENT"
  | "ACTION_DUE_SOON"
  | "ACTION_OVERDUE";

export const NOTIFICATION_LABEL: Record<NotificationType, string> = {
  ACTION_ASSIGNED: "Acțiune alocată",
  ACTION_REASSIGNED: "Acțiune realocată",
  ACTION_REJECTED: "Remediere respinsă",
  ACTION_VERIFIED: "Acțiune verificată",
  ACTION_COMMENT: "Comentariu nou",
  ACTION_DUE_SOON: "Termen apropiat",
  ACTION_OVERDUE: "Termen depășit",
};

export interface NotifyInput {
  orgId: string;
  /** Recipient. Nothing is sent when this is null — an unassigned action has nobody to tell. */
  userId: string | null | undefined;
  type: NotificationType;
  title: string;
  body?: string;
  severity?: "info" | "warning" | "critical";
  actionId?: string | null;
  inspectionId?: string | null;
  questionText?: string;
  siteName?: string;
  /** Suppress self-notification (you commented on your own action). */
  actorId?: string;
}

export async function notify(input: NotifyInput): Promise<string | null> {
  if (!input.userId) return null;
  // Never notify someone about their own action.
  if (input.actorId && input.actorId === input.userId) return null;

  const user = await prisma.user.findFirst({
    where: { id: input.userId, orgId: input.orgId, active: true },
    select: { id: true, email: true, name: true },
  });
  if (!user) return null;

  const channels = ["inapp"];
  const emailResult = await sendEmail({
    to: user.email,
    subject: input.title,
    body: input.body ?? "",
  });
  if (emailResult.sent) channels.push("email");

  const created = await prisma.notification.create({
    data: {
      orgId: input.orgId,
      userId: user.id,
      type: input.type,
      title: input.title,
      body: input.body ?? "",
      severity: input.severity ?? "info",
      actionId: input.actionId ?? null,
      inspectionId: input.inspectionId ?? null,
      questionText: input.questionText ?? "",
      siteName: input.siteName ?? "",
      channels: channels.join(","),
    },
  });

  return created.id;
}

/**
 * Notification raised when a checklist item fails an audit and the corrective
 * action lands on its responsible person. This is the core of the feature: the
 * person accountable for that line item learns about it without anyone chasing.
 */
export async function notifyAuditFailure(params: {
  orgId: string;
  assigneeId: string | null | undefined;
  actorId: string;
  actionId: string;
  inspectionId: string;
  questionText: string;
  templateTitle: string;
  siteName: string;
  priority: ActionPriority;
  dueDate: Date | null;
}): Promise<string | null> {
  const priorityLabel = ACTION_PRIORITY_LABEL[params.priority] ?? params.priority;
  const due = params.dueDate
    ? ` Termen: ${params.dueDate.toLocaleDateString("ro-RO", { day: "2-digit", month: "short", year: "numeric" })}.`
    : "";

  return notify({
    orgId: params.orgId,
    userId: params.assigneeId,
    actorId: params.actorId,
    type: "ACTION_ASSIGNED",
    severity: params.priority === "CRITICAL" ? "critical" : params.priority === "HIGH" ? "warning" : "info",
    title: `Neconformitate la „${params.questionText}”`,
    body:
      `A picat la audit în „${params.templateTitle}”${params.siteName ? ` — ${params.siteName}` : ""}. ` +
      `Ești responsabil pentru acest punct, deci ți-a fost alocată acțiunea corectivă ` +
      `(prioritate ${priorityLabel.toLowerCase()}).${due}`,
    actionId: params.actionId,
    inspectionId: params.inspectionId,
    questionText: params.questionText,
    siteName: params.siteName,
  });
}

// ------------------------------------------------------------------ email

interface EmailResult {
  sent: boolean;
  reason?: string;
}

/**
 * Email channel. Wire a real transport here (Resend, SES, SMTP) — the rest of
 * the system already records intent, so this is the only place that changes.
 */
async function sendEmail(msg: {
  to: string;
  subject: string;
  body: string;
}): Promise<EmailResult> {
  if (!process.env.SMTP_URL && !process.env.RESEND_API_KEY) {
    // Not configured. Say so loudly in dev rather than pretending it worked.
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[notify] email channel not configured — in-app only. Would have sent to ${msg.to}: "${msg.subject}"`,
      );
    }
    return { sent: false, reason: "not-configured" };
  }

  // Intentionally unimplemented: adding a transport is a deployment decision,
  // not something to guess at. Returning `sent: false` keeps the audit trail
  // honest until it is wired up.
  return { sent: false, reason: "transport-not-implemented" };
}

// ------------------------------------------------------------------ queries

export async function unreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}
