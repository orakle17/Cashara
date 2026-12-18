"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isLocale, LANG_COOKIE } from "@/i18n";
import { pidginOffered } from "@/server/i18n";
import { getSignedInUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { refreshTipsForLanguage } from "@/server/tips";

/** Only come back to a Cashara screen, never to another site. */
function safeBack(value: unknown): string {
  const v = typeof value === "string" ? value : "/";
  return /^\/[a-z0-9/_?=&.-]*$/i.test(v) && !v.startsWith("//") ? v : "/";
}

/** English or Pidgin: kept on this phone for a year and, when signed in, on the profile. */
export async function chooseLanguage(form: FormData): Promise<void> {
  const language = form.get("language");
  const back = safeBack(form.get("back"));
  if (!isLocale(language)) redirect(back);
  if (language === "pcm" && !(await pidginOffered())) redirect(back);
  (await cookies()).set(LANG_COOKIE, language, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  const user = await getSignedInUser();
  if (user) {
    const supabase = await createUserClient();
    await supabase.rpc("set_language", { p_language: language });
    // Tips are written out when they're made, so write them again in the new language.
    await refreshTipsForLanguage(user.id, language).catch(() => undefined);
  }
  redirect(back);
}
