import "server-only";
import { redirect } from "next/navigation";
import { getSignedInUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";

export type StaffRole = "reviewer" | "support" | "administrator";

export interface Staff {
  userId: string;
  displayName: string;
  role: StaffRole;
}

export const ROLE_LABEL: Record<StaffRole, string> = {
  reviewer: "Reviewer",
  support: "Support",
  administrator: "Administrator",
};

/** Reviewers can look; support and administrators can change disputes. */
export function canEditDisputes(role: StaffRole): boolean {
  return role === "support" || role === "administrator";
}

/** The signed-in team member (active, in staff_members), whatever their sign-in step. */
export async function findStaff(): Promise<Staff | null> {
  const user = await getSignedInUser();
  if (!user) return null;
  const { data } = await createAdminClient()
    .from("staff_members")
    .select("display_name, role, active")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data?.active) return null;
  return { userId: user.id, displayName: data.display_name, role: data.role as StaffRole };
}

/** Whether this session finished two-step sign-in (a code from the authenticator app). */
export async function hasSecondStep(): Promise<boolean> {
  const supabase = await createUserClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.currentLevel === "aal2";
}

/** For every admin page and action: a team member who has done both sign-in steps. */
export async function requireStaff(): Promise<Staff> {
  const staff = await findStaff();
  if (!staff) redirect("/admin/sign-in");
  if (!(await hasSecondStep())) redirect("/admin/two-step");
  return staff;
}

/** Writes "who looked at what" to the audit log. Every admin view of personal data calls it. */
export async function logView(staff: Staff, table: string, id: string | null): Promise<void> {
  const { error } = await createAdminClient().rpc("staff_log_view", {
    p_staff_user_id: staff.userId,
    p_target_table: table,
    p_target_id: id,
  });
  if (error) throw new Error("Couldn't write to the audit log");
}
