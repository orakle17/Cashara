"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { normalisePhone } from "@/lib/format";
import { createUserClient } from "@/server/supabase/server";
import { isOpenForSignUp } from "@/server/launch";
import { readAuthEnv } from "@/server/supabase/env";
import { getMessages } from "@/server/i18n";

const PHONE_COOKIE = "cashara_signin_phone";

export interface PhoneState {
  phone: string;
  error?: string;
}

export interface CodeState {
  error?: string;
  notice?: string;
}

async function rememberPhone(phone: string) {
  (await cookies()).set(PHONE_COOKIE, phone, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });
}

export async function pendingPhone(): Promise<string | null> {
  return normalisePhone((await cookies()).get(PHONE_COOKIE)?.value ?? "");
}

export async function requestCode(_prev: PhoneState, form: FormData): Promise<PhoneState> {
  const typed = String(form.get("phone") ?? "");
  const m = await getMessages();
  if (!readAuthEnv()) return { phone: typed, error: m.signIn.errors.notSwitchedOn };
  if (!(await isOpenForSignUp())) {
    return { phone: typed, error: m.signIn.errors.notOpen };
  }
  const phone = normalisePhone(typed);
  if (!phone) {
    return {
      phone: typed,
      error: m.signIn.errors.badPhone,
    };
  }
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) return { phone: typed, error: authErrorMessage(error, m.authErrors) };
  await rememberPhone(phone);
  redirect("/sign-in/code");
}

export async function verifyCode(_prev: CodeState, form: FormData): Promise<CodeState> {
  const phone = await pendingPhone();
  if (!phone) redirect("/sign-in");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const m = await getMessages();
  if (!/^\d{6}$/.test(code)) return { error: m.signIn.errors.badCode };

  const supabase = await createUserClient();
  const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
  if (error) return { error: authErrorMessage(error, m.authErrors) };
  (await cookies()).delete(PHONE_COOKIE);
  redirect("/home");
}

export async function resendCode(): Promise<CodeState> {
  const phone = await pendingPhone();
  if (!phone) redirect("/sign-in");
  const supabase = await createUserClient();
  const m = await getMessages();
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) return { error: authErrorMessage(error, m.authErrors) };
  return { notice: m.signIn.errors.resent };
}

export async function signOut() {
  if (readAuthEnv()) {
    const supabase = await createUserClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
