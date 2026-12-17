"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { normalisePhone } from "@/lib/format";
import { createUserClient } from "@/server/supabase/server";
import { isOpenForSignUp } from "@/server/launch";
import { readAuthEnv } from "@/server/supabase/env";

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
  if (!readAuthEnv())
    return { phone: typed, error: "Sign-in isn't switched on for this test build yet." };
  if (!(await isOpenForSignUp())) {
    return { phone: typed, error: "Cashara isn't open yet. Please come back soon." };
  }
  const phone = normalisePhone(typed);
  if (!phone) {
    return {
      phone: typed,
      error:
        "That doesn't look like a Nigerian mobile number. It should be 11 digits, like 0803 123 4567.",
    };
  }
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) return { phone: typed, error: authErrorMessage(error) };
  await rememberPhone(phone);
  redirect("/sign-in/code");
}

export async function verifyCode(_prev: CodeState, form: FormData): Promise<CodeState> {
  const phone = await pendingPhone();
  if (!phone) redirect("/sign-in");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code))
    return { error: "The code is 6 numbers. Check the text we sent and try again." };

  const supabase = await createUserClient();
  const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
  if (error) return { error: authErrorMessage(error) };
  (await cookies()).delete(PHONE_COOKIE);
  redirect("/home");
}

export async function resendCode(): Promise<CodeState> {
  const phone = await pendingPhone();
  if (!phone) redirect("/sign-in");
  const supabase = await createUserClient();
  const { error } = await supabase.auth.signInWithOtp({ phone });
  if (error) return { error: authErrorMessage(error) };
  return { notice: "We've sent a new code." };
}

export async function signOut() {
  if (readAuthEnv()) {
    const supabase = await createUserClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
