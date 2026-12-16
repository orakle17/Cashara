"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isGoalCategory } from "@/domain/tips/goals";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";
import { rebuildTips } from "@/server/tips";

export interface FeedbackState {
  sent?: boolean;
  error?: string;
}

/** "This isn't right": saved for the team's weekly review of rules and templates. */
export async function sendTipFeedback(
  tipId: string,
  _prev: FeedbackState,
  form: FormData,
): Promise<FeedbackState> {
  const user = await requireUser();
  const note =
    String(form.get("note") ?? "")
      .trim()
      .slice(0, 500) || null;
  const supabase = await createUserClient();
  const { data: tip } = await supabase
    .from("tips")
    .select("id, template_id")
    .eq("id", tipId)
    .maybeSingle();
  if (!tip) return { error: "We couldn't find that tip. Refresh the page and try again." };
  const { error } = await supabase
    .from("tip_feedback")
    .insert({ user_id: user.id, tip_id: tip.id, template_id: tip.template_id, note });
  if (error) return { error: "We couldn't send that just now. Please try again in a minute." };
  return { sent: true };
}

export interface GoalState {
  error?: string;
}

export async function saveGoal(_prev: GoalState, form: FormData): Promise<GoalState> {
  const user = await requireUser();
  const category = form.get("goal");
  if (!isGoalCategory(category)) return { error: "Choose one of the goals above." };
  const admin = createAdminClient();
  const off = await admin
    .from("goals")
    .update({ active: false })
    .eq("user_id", user.id)
    .eq("active", true);
  if (off.error) return { error: "We couldn't save your goal. Please try again in a minute." };
  const { error } = await admin.from("goals").insert({ user_id: user.id, category, active: true });
  if (error) return { error: "We couldn't save your goal. Please try again in a minute." };
  await rebuildTips(admin, user.id).catch(() => undefined);
  revalidatePath("/tips");
  redirect("/tips");
}
