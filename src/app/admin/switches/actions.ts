"use server";

import { revalidatePath } from "next/cache";
import { cantSwitchOn, readReason } from "@/domain/features/switches";
import { getConfig } from "@/server/adapters";
import { requireStaff } from "@/server/admin/staff";
import { FEATURES, type Feature } from "@/server/config";
import { createAdminClient } from "@/server/supabase/admin";

export interface SwitchState {
  error?: string;
  done?: string;
}

/** Turn a partner feature on or off. Administrators only, with a reason; logged. */
export async function setFeature(
  feature: string,
  on: boolean,
  _prev: SwitchState,
  form: FormData,
): Promise<SwitchState> {
  const staff = await requireStaff();
  if (staff.role !== "administrator") return { error: "Only administrators can do this." };
  if (!(FEATURES as readonly string[]).includes(feature)) return { error: "Unknown feature." };
  if (on) {
    const { data: ticked } = await createAdminClient().from("launch_confirmations").select("key");
    const confirmed = new Set((ticked ?? []).map((t) => t.key));
    const blocked = cantSwitchOn(feature as Feature, getConfig(), confirmed);
    if (blocked) return { error: blocked };
  }
  const reason = readReason(String(form.get("reason") ?? ""));
  if (!reason.ok) return { error: reason.error };
  const { error } = await createAdminClient().rpc("staff_set_feature", {
    p_staff_user_id: staff.userId,
    p_key: feature,
    p_enabled: on,
    p_note: reason.reason,
  });
  if (error) return { error: "We couldn't save that. Try again in a minute." };
  revalidatePath("/", "layout");
  return { done: on ? "Switched on." : "Switched off." };
}
