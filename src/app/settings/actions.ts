"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { normalisePhone } from "@/lib/format";
import { removeAllPilotFiles, removeFilesForConsent } from "@/server/pilot";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";

/** Withdraws one of the person's consents (public.withdraw_consent applies the rules). */
export async function withdrawConsent(consentId: string): Promise<void> {
  const user = await requireUser();
  const supabase = await createUserClient();
  const { error } = await supabase.rpc("withdraw_consent", { p_consent_id: consentId });
  // A report the person shared: delete the files they uploaded under this consent.
  if (!error) await removeFilesForConsent(user.id, consentId).catch(() => undefined);
  revalidatePath("/settings/consents");
  revalidatePath("/report");
  revalidatePath("/home");
  redirect(`/settings/consents?${error ? "problem" : "withdrawn"}=${consentId}#${consentId}`);
}

export interface DeleteState {
  error?: string;
  notice?: string;
}

async function personPhone(): Promise<{ userId: string; phone: string | null }> {
  const user = await requireUser();
  return { userId: user.id, phone: normalisePhone(user.phone ?? "") };
}

/** Step 1 of deleting: text a fresh code to the person's own number. */
export async function sendDeletionCode(): Promise<DeleteState> {
  const { phone } = await personPhone();
  if (!phone) return { error: "We couldn't find your phone number. Sign out and sign in again." };
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: false },
  });
  if (error) return { error: authErrorMessage(error) };
  redirect("/settings/delete/confirm");
}

export async function resendDeletionCode(): Promise<DeleteState> {
  const { phone } = await personPhone();
  if (!phone) return { error: "We couldn't find your phone number. Sign out and sign in again." };
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: false },
  });
  if (error) return { error: authErrorMessage(error) };
  return { notice: "We've sent a new code." };
}

/**
 * Step 2: check the code, then delete. Open disputes are withdrawn and consents marked
 * withdrawn first (public.prepare_account_deletion); deleting the sign-in account then
 * removes everything else and keeps consent records with the person removed.
 */
export async function confirmDeletion(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  const { userId, phone } = await personPhone();
  if (!phone) return { error: "We couldn't find your phone number. Sign out and sign in again." };
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) {
    return { error: "The code is 6 numbers. Check the text we sent and try again." };
  }
  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
  if (error) return { error: authErrorMessage(error) };
  if (data.user?.id !== userId) {
    return { error: "That code is for a different account. Sign out and sign in again." };
  }

  const admin = createAdminClient();
  try {
    await removeAllPilotFiles(userId);
  } catch {
    return {
      error:
        "We couldn't delete your account just now. Nothing was deleted: try again in a minute.",
    };
  }
  const prepared = await admin.rpc("prepare_account_deletion", { p_user_id: userId });
  if (prepared.error) {
    return {
      error:
        "We couldn't delete your account just now. Nothing was deleted: try again in a minute.",
    };
  }
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) {
    return {
      error:
        "We couldn't finish deleting your account. Your consents have been withdrawn, so nothing more will happen with your data. Please try again in a minute.",
    };
  }
  await supabase.auth.signOut().catch(() => undefined);
  redirect("/account-deleted");
}
