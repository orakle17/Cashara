"use server";

import { revalidatePath } from "next/cache";
import { CONFIRMATIONS } from "@/domain/launch/checks";
import { requireStaff } from "@/server/admin/staff";
import { createAdminClient } from "@/server/supabase/admin";

export interface LaunchItemState {
  error?: string;
  done?: string;
}

/** An administrator ticks (or unticks) an item, saying who confirmed it and how. */
export async function setLaunchItem(
  key: string,
  confirmed: boolean,
  _prev: LaunchItemState,
  form: FormData,
): Promise<LaunchItemState> {
  const staff = await requireStaff();
  if (staff.role !== "administrator") return { error: "Only administrators can do this." };
  if (!CONFIRMATIONS.some((c) => c.key === key)) return { error: "Unknown item." };
  const note = String(form.get("note") ?? "").trim();
  if (confirmed && note.length < 3) {
    return { error: 'Say who confirmed it and how, for example "Lawyer\'s email, 3 March".' };
  }
  if (note.length > 500) return { error: "Keep the note under 500 characters." };
  const { error } = await createAdminClient().rpc("staff_set_launch_item", {
    p_staff_user_id: staff.userId,
    p_key: key,
    p_confirmed: confirmed,
    p_note: confirmed ? note : "Unticked",
  });
  if (error) return { error: "We couldn't save that. Try again in a minute." };
  revalidatePath("/admin/launch");
  return { done: confirmed ? "Ticked." : "Unticked." };
}
