/** Where a notification takes people when they tap it. */
export type NotificationType =
  "report_change" | "reminder" | "new_tip" | "dispute_update" | "offer_update" | "system";

const BY_TYPE: Record<NotificationType, string> = {
  report_change: "/report",
  reminder: "/tips",
  new_tip: "/tips",
  dispute_update: "/report?tab=disputes",
  offer_update: "/offers",
  system: "/home",
};

export function notificationLink(type: string, link: string | null, title = ""): string {
  if (link && /^\/[a-z]/.test(link)) return link;
  if (type === "system" && /credit builder/i.test(title)) return "/build";
  return BY_TYPE[type as NotificationType] ?? "/home";
}
