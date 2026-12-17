"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { notificationLink } from "@/domain/notifications/links";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

/** Opens a notification: marks it read, then goes where it points (always inside the app). */
export async function openNotification(id: string): Promise<void> {
  await requireUser();
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("notifications")
    .select("type, title, link")
    .eq("id", id)
    .maybeSingle();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  revalidatePath("/notifications");
  revalidatePath("/home");
  redirect(data ? notificationLink(data.type, data.link, data.title) : "/notifications");
}

export async function markAllRead(): Promise<void> {
  await requireUser();
  const supabase = await createUserClient();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  revalidatePath("/notifications");
  revalidatePath("/home");
}

/** Settings → Notifications: monthly reminders on or off. */
export async function setReminders(on: boolean): Promise<void> {
  const user = await requireUser();
  const supabase = await createUserClient();
  await supabase.from("profiles").update({ reminders: on }).eq("user_id", user.id);
  revalidatePath("/settings");
  revalidatePath("/notifications");
}
