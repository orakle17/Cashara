/**
 * Languages people can choose: English and Pidgin (Naijá, code "pcm").
 * Every sentence lives in src/i18n/en.ts; src/i18n/pcm.ts must have the same sentences
 * (the type checker refuses to build if one is missing). Blanks are written {like_this}.
 */
export const LOCALES = ["en", "pcm"] as const;
export type Locale = (typeof LOCALES)[number];

/** The cookie that keeps the choice on this phone (works before sign-in). */
export const LANG_COOKIE = "cashara_lang";

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", pcm: "Naijá (Pidgin)" };

/** For the page's lang attribute. */
export const HTML_LANG: Record<Locale, string> = { en: "en-NG", pcm: "pcm" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Fills {blanks}. A blank with no value stays visible, so a gap is never silent. */
export function say(text: string, values: Record<string, string | number> = {}): string {
  return text.replace(/\{([a-z_]+)\}/gi, (whole, key: string) =>
    values[key] === undefined ? whole : String(values[key]),
  );
}

/** "1 month" / "3 months": picks the right form for a count. */
export function plural(n: number, one: string, many: string): string {
  return say(n === 1 ? one : many, { n });
}
