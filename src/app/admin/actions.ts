"use server";

import { redirect } from "next/navigation";
import { findStaff } from "@/server/admin/staff";
import { createUserClient } from "@/server/supabase/server";
import { readAuthEnv } from "@/server/supabase/env";

export interface StaffSignInState {
  email: string;
  error?: string;
}

const WRONG = "That email and password don't match a team account. Check them and try again.";

/** Step 1: email and password. Step 2 (a code from the authenticator app) comes next. */
export async function staffSignIn(
  _prev: StaffSignInState,
  form: FormData,
): Promise<StaffSignInState> {
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!readAuthEnv()) return { email, error: "Sign-in isn't switched on for this test build yet." };
  if (!email || !password) return { email, error: "Type your work email and password." };
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 429) return { email, error: "Too many tries. Wait a few minutes." };
    if (error.name === "AuthRetryableFetchError" || error.status === 0) {
      return { email, error: "We couldn't connect. Check your internet connection." };
    }
    return { email, error: WRONG };
  }
  if (!(await findStaff())) {
    await supabase.auth.signOut();
    return { email, error: WRONG };
  }
  redirect("/admin/two-step");
}

export interface TwoStepState {
  error?: string;
  factorId?: string;
  qrCode?: string;
  secret?: string;
}

/** First time only: links an authenticator app to this team account. */
export async function startAuthenticatorSetup(): Promise<TwoStepState> {
  if (!(await findStaff())) redirect("/admin/sign-in");
  const supabase = await createUserClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors?.totp.length) redirect("/admin/two-step");
  // Clear half-finished set-ups so the new code is the only one.
  for (const f of factors?.all ?? []) {
    if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Cashara admin ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error || !data) return { error: "We couldn't start the set-up. Refresh and try again." };
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Checks the 6-digit code from the authenticator app. */
export async function verifySecondStep(prev: TwoStepState, form: FormData): Promise<TwoStepState> {
  if (!(await findStaff())) redirect("/admin/sign-in");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return { ...prev, error: "Type the 6-digit code from your app." };
  const supabase = await createUserClient();
  let factorId = String(form.get("factorId") ?? "");
  if (!factorId) {
    const { data } = await supabase.auth.mfa.listFactors();
    factorId = data?.totp[0]?.id ?? "";
  }
  if (!factorId) redirect("/admin/two-step");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) {
    return {
      ...prev,
      error: "That code isn't right or has expired. Wait for a new code in your app and try again.",
    };
  }
  redirect("/admin/disputes");
}

export async function staffSignOut(): Promise<void> {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  redirect("/admin/sign-in");
}
