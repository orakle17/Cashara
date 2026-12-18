import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { en, type Messages } from "@/i18n/en";
import { isLocale, LANG_COOKIE, type Locale } from "@/i18n";
import { pcm } from "@/i18n/pcm";
import { getFeatures } from "@/server/features";
import { createAdminClient } from "@/server/supabase/admin";

const MESSAGES: Record<Locale, Messages> = { en, pcm };

/** Is Pidgin offered right now? (Team admin → Switches → Pidgin.) */
export const pidginOffered = cache(async (): Promise<boolean> => (await getFeatures()).pidgin);

/** The language for this page: the phone's choice, if that language is offered. */
export const getLocale = cache(async (): Promise<Locale> => {
  // Reading the cookie also tells Next.js the page depends on it (never cached as static).
  const chosen = (await cookies()).get(LANG_COOKIE)?.value;
  if (!isLocale(chosen) || chosen === "en") return "en";
  return (await pidginOffered()) ? chosen : "en";
});

/** Has a fluent reader signed the Pidgin off? (Team admin → Launch.) Until then it's a draft. */
export const pidginReviewed = cache(async (): Promise<boolean> => {
  try {
    const { data } = await createAdminClient()
      .from("launch_confirmations")
      .select("key")
      .eq("key", "founders.pidgin")
      .maybeSingle();
    return Boolean(data);
  } catch {
    return false;
  }
});

export const getMessages = cache(async (): Promise<Messages> => MESSAGES[await getLocale()]);

export function messagesFor(locale: Locale): Messages {
  return MESSAGES[locale];
}
