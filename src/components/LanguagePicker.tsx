import { LOCALE_NAMES, LOCALES, type Locale } from "@/i18n";
import type { Messages } from "@/i18n/en";

/**
 * English or Naijá (Pidgin). Two real buttons in a form, so it works without JavaScript and
 * on slow phones. The choice is kept on this phone and, when signed in, on the profile.
 */
export function LanguagePicker({
  current,
  action,
  labels,
  draft,
  back = "/",
}: {
  current: Locale;
  action: (form: FormData) => Promise<void>;
  labels: Messages["language"];
  /** "Draft Pidgin", shown until a fluent reader has signed the Pidgin off. */
  draft?: string;
  /** Where to come back to after choosing. */
  back?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="back" value={back} />
      <p id="language-heading" className="text-sm font-extrabold">
        {labels.choose}
      </p>
      <div role="group" aria-labelledby="language-heading" className="grid grid-cols-2 gap-2">
        {LOCALES.map((l) => (
          <button
            key={l}
            type="submit"
            name="language"
            value={l}
            aria-pressed={current === l}
            className={`flex min-h-12 flex-col items-center justify-center rounded-full px-3 text-[15px] font-extrabold ${
              current === l ? "bg-ink text-white" : "bg-card text-ink ring-2 ring-divider"
            }`}
          >
            <span lang={l === "pcm" ? "pcm" : "en"}>{LOCALE_NAMES[l]}</span>
            {l === "pcm" && draft && (
              <span className="text-[11px] font-semibold opacity-80">{draft}</span>
            )}
          </button>
        ))}
      </div>
    </form>
  );
}
