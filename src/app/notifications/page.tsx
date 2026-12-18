import type { Metadata } from "next";
import { NotificationsView } from "@/components/NotificationsView";
import { getMessages } from "@/server/i18n";
import { loadNotifications } from "@/server/notifications";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { markAllRead, openNotification, setReminders } from "./actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).notifications.metaTitle };
}

export default async function NotificationsPage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const [items, profile, all] = await Promise.all([
    loadNotifications(supabase),
    supabase.from("profiles").select("reminders").eq("user_id", user.id).maybeSingle(),
    getMessages(),
  ]);
  const remindersOn = profile.data?.reminders ?? true;
  return (
    <NotificationsView
      items={items}
      back="/home"
      open={(id) => openNotification.bind(null, id)}
      markAll={markAllRead}
      remindersOn={remindersOn}
      toggleReminders={setReminders.bind(null, !remindersOn)}
      note={
        <p className="px-1 text-[13px] leading-relaxed text-muted">{all.notifications.inAppNote}</p>
      }
    />
  );
}
