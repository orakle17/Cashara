import Link from "next/link";
import { redirect } from "next/navigation";
import { Illustration } from "@/components/Illustration";
import { Logo } from "@/components/Logo";
import { COMPANY_NAME } from "@/content/legal";
import { LanguagePicker } from "@/components/LanguagePicker";
import { say } from "@/i18n";
import { getLocale, getMessages, pidginOffered } from "@/server/i18n";
import { getSignedInUser } from "@/server/session";
import { chooseLanguage } from "./language-actions";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  if (await getSignedInUser()) redirect("/home");
  const [m, locale, offered] = await Promise.all([getMessages(), getLocale(), pidginOffered()]);
  return (
    <main className="flex min-h-dvh flex-col">
      <section className="relative overflow-hidden bg-mint px-5 pt-5 pb-8">
        <Logo />
        <div className="mt-6 flex items-end justify-between gap-2">
          <h1 className="max-w-[210px] pb-4 text-[34px] leading-[1.08] font-extrabold tracking-[-1.2px]">
            {m.welcome.title}
          </h1>
          <Illustration
            name="tips-climb"
            alt={m.welcome.illustrationAlt}
            width={140}
            height={187}
            priority
          />
        </div>
      </section>
      <section className="-mt-4 flex grow flex-col gap-5 rounded-t-[32px] bg-page px-5 pt-7 pb-8">
        <ul className="flex flex-col gap-3">
          {m.welcome.promises.map((p) => (
            <li
              key={p}
              className="flex items-center gap-3 rounded-[20px] bg-card px-4 py-3.5 text-[15px] font-semibold"
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mint-light text-brand-text"
                aria-hidden="true"
              >
                ✓
              </span>
              {p}
            </li>
          ))}
        </ul>
        <div className="grow" />
        {offered && (
          <LanguagePicker
            current={locale}
            action={chooseLanguage}
            labels={m.language}
            draft={m.common.draftTranslation}
          />
        )}
        <Link
          href="/sign-in"
          className="flex min-h-[58px] items-center justify-center rounded-full bg-brand text-[17px] font-extrabold text-ink"
        >
          {m.welcome.start}
        </Link>
        <Link
          href="/examples"
          className="flex min-h-[52px] items-center justify-center rounded-full bg-card text-[15px] font-extrabold text-ink"
        >
          {m.welcome.example}
        </Link>
        <p className="text-center text-[13px] leading-relaxed text-muted">
          <Link href="/privacy" className="font-extrabold text-violet-text underline">
            {m.common.privacyNotice}
          </Link>{" "}
          · {say(m.welcome.runBy, { company: COMPANY_NAME })}
        </p>
      </section>
    </main>
  );
}
