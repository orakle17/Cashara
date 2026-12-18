import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import Link from "next/link";
import { DRAFT_LABEL } from "@/content/legal";
import { loadConsentViews } from "@/server/privacy";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { withdrawConsent } from "../actions";
import { SettingsShell } from "../Shell";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).consentsScreen.metaTitle };
}

type Props = { searchParams: Promise<{ withdrawn?: string; problem?: string }> };

export default async function ConsentsPage({ searchParams }: Props) {
  await requireUser();
  const [consents, { withdrawn, problem }, all] = await Promise.all([
    loadConsentViews(await createUserClient()),
    searchParams,
    getMessages(),
  ]);
  const m = all.consentsScreen;
  const reportOn = consents.some((c) => c.type === "credit_report_pull" && c.current);

  return (
    <SettingsShell
      back="/settings"
      backLabel={all.settings.backToSettings}
      title={m.title}
      intro={m.intro}
    >
      {problem && (
        <p
          role="alert"
          className="rounded-[18px] bg-peach px-4 py-3 text-[15px] leading-snug font-semibold text-[#5a2a10]"
        >
          {m.problem}
        </p>
      )}
      {withdrawn && (
        <p
          role="status"
          className="rounded-[18px] bg-mint-light px-4 py-3 text-[15px] font-semibold"
        >
          {m.done}
        </p>
      )}
      {!reportOn && (
        <section className="flex flex-col gap-2.5 rounded-[26px] bg-lilac p-[18px]">
          <p className="text-[17px] font-extrabold">{m.notUpdated}</p>
          <p className="text-sm leading-relaxed text-[#3a2a8c]">{m.notUpdatedBody}</p>
          <Link
            href="/welcome/identity"
            prefetch={false}
            className="flex min-h-11 items-center self-start rounded-full bg-brand px-5 text-[15px] font-extrabold text-ink"
          >
            {m.turnBackOn}
          </Link>
        </section>
      )}
      {consents.length === 0 && (
        <p className="rounded-3xl bg-card p-5 text-sm text-muted">{m.none}</p>
      )}
      {consents.map((c) => (
        <section
          key={c.id}
          id={c.id}
          className="flex scroll-mt-6 flex-col gap-2.5 rounded-3xl bg-card p-4"
        >
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[17px] font-extrabold">{c.title}</h2>
            <p className="text-sm leading-snug text-muted">{c.about}</p>
            <p
              className={`flex items-center gap-1.5 pt-1 text-xs font-extrabold ${c.current ? "text-brand-text" : "text-muted"}`}
            >
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${c.current ? "bg-status-good" : "bg-muted"}`}
              />
              {c.status}
            </p>
          </div>
          <details>
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-extrabold text-brand-text [&::-webkit-details-marker]:hidden">
              {m.read}
            </summary>
            <p className="rounded-2xl bg-page p-3 text-[13px] leading-relaxed" lang="en">
              {c.wordingText}
            </p>
            <p className="pt-1.5 text-xs text-muted">
              {say(m.version, { version: c.wordingVersion })}
              {c.wordingVersion.includes("draft") ? ` · ${DRAFT_LABEL}` : ""}
            </p>
          </details>
          {c.cannotWithdraw && (
            <p className="text-[13px] leading-snug text-muted">{c.cannotWithdraw}</p>
          )}
          {c.canWithdraw && (
            <details>
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-extrabold text-muted-strong [&::-webkit-details-marker]:hidden">
                {m.withdraw}
              </summary>
              <form action={withdrawConsent.bind(null, c.id)} className="flex flex-col gap-2">
                <p className="text-sm leading-relaxed">{c.withdrawExplain}</p>
                <button
                  type="submit"
                  className="flex min-h-12 items-center justify-center self-start rounded-full border-2 border-ink px-5 text-[15px] font-extrabold"
                >
                  {m.withdrawConfirm}
                </button>
              </form>
            </details>
          )}
        </section>
      ))}
    </SettingsShell>
  );
}
