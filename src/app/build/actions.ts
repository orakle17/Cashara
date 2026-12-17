"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

/** "Tell me when it's ready": join or leave the credit builder waiting list. */
export async function joinWaitlist(): Promise<void> {
  const user = await requireUser();
  const supabase = await createUserClient();
  await supabase.from("credit_builder_waitlist").insert({ user_id: user.id });
  revalidatePath("/build");
  revalidatePath("/settings");
}

export async function leaveWaitlist(): Promise<void> {
  const user = await requireUser();
  const supabase = await createUserClient();
  await supabase.from("credit_builder_waitlist").delete().eq("user_id", user.id);
  revalidatePath("/build");
  revalidatePath("/settings");
}
