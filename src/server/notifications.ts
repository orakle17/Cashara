import "server-only";
import { getFeatures } from "@/server/features";
import { messagesFor } from "@/server/i18n";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreditReport } from "@/domain/credit";
import { notificationLink } from "@/domain/notifications/links";
import { reportChangeNotice, reportChanges } from "@/domain/notifications/report-changes";
import type { Database } from "@/server/supabase/database.types";

type Client = SupabaseClient<Database>;

export interface NotificationView {
  id: string;
  title: string;
  body: string;
  href: string;
  unread: boolean;
  at: string;
  type: string;
}

export async function loadNotifications(client: Client, limit = 50): Promise<NotificationView[]> {
  const { data } = await client
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    href: notificationLink(n.type, n.link, n.title),
    unread: n.read_at === null,
    at: n.created_at,
    type: n.type,
  }));
}

export async function unreadCount(client: Client): Promise<number> {
  const { count } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return count ?? 0;
}

/**
 * "Your report changed": compares a new report with the one before and, if anything
 * changed, adds one notification. In-app only for now: texts and WhatsApp go through the
 * messaging adapter once a provider and the wording are approved.
 */
export async function notifyReportChange(
  admin: Client,
  userId: string,
  before: CreditReport | null,
  after: CreditReport | null,
): Promise<void> {
  // In the person's language (Pidgin only while it's switched on).
  const [{ data: profile }, features] = await Promise.all([
    admin.from("profiles").select("language").eq("user_id", userId).maybeSingle(),
    getFeatures(),
  ]);
  const m = messagesFor(profile?.language === "pcm" && features.pidgin ? "pcm" : "en");
  const notice = reportChangeNotice(
    reportChanges(before, after, m.notifications, m.report.accountTypes),
    m.notifications,
  );
  if (!notice) return;
  await admin.from("notifications").insert({
    user_id: userId,
    type: "report_change",
    title: notice.title,
    body: notice.body,
    link: "/report",
  });
}
