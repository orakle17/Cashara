import type { Metadata } from "next";
import Link from "next/link";
import { DRAFT_LABEL } from "@/content/legal";
import { loadConsentViews } from "@/server/privacy";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { withdrawConsent } from "../actions";
import { SettingsShell } from "../Shell";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your consents" };

type Props = { searchParams: Promise<{ withdrawn?: string; problem?: string }> };

export default async function ConsentsPage({ searchParams }: Props) {
  await requireUser();
  const [consents, { withdrawn, problem }] = await Promise.all([
    loadConsentViews(await createUserClient()),
    searchParams,
  ]);
  const reportOn = consents.some((c) => c.type === "credit_report_pull" && c.current);

  return (
    <SettingsShell
      back="/settings"
      backLabel="Back to Settings"
      title="Your consents"
      intro="Everything you've agreed to, with the exact words you saw. You can withdraw a consent at any time."
    >
      {problem && (
        <p
          role="alert"
          className="rounded-[18px] bg-peach px-4 py-3 text-[15px] leading-snug font-semibold text-[#5a2a10]"
        >
          We couldn&apos;t withdraw that consent. It may have changed: check it below and try again.
        </p>
      )}
      {withdrawn && (
        <p
          role="status"
          className="rounded-[18px] bg-mint-light px-4 py-3 text-[15px] font-semibold"
        >
          Done. That consent is withdrawn.
        </p>
      )}
      {!reportOn && (
        <section className="flex flex-col gap-2.5 rounded-[26px] bg-lilac p-[18px]">
          <p className="text-[17px] font-extrabold">Your report isn&apos;t being updated</p>
          <p className="text-sm leading-relaxed text-[#3a2a8c]">
            You&apos;ve withdrawn consent to get your report from CRC. Turn it back on to get an
            up-to-date report and tips.
          </p>
          <Link
            href="/welcome/identity"
            prefetch={false}
            className="flex min-h-11 items-center self-start rounded-full bg-brand px-5 text-[15px] font-extrabold text-ink"
          >
            Turn it back on
          </Link>
        </section>
      )}
      {consents.length === 0 && (
        <p className="rounded-3xl bg-card p-5 text-sm text-muted">
          You haven&apos;t given any consents yet.
        </p>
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
              Read what you agreed to
            </summary>
            <p className="rounded-2xl bg-page p-3 text-[13px] leading-relaxed">{c.wordingText}</p>
            <p className="pt-1.5 text-xs text-muted">
              Wording version {c.wordingVersion}
              {c.wordingVersion.includes("draft") ? ` · ${DRAFT_LABEL}` : ""}
            </p>
          </details>
          {c.cannotWithdraw && (
            <p className="text-[13px] leading-snug text-muted">{c.cannotWithdraw}</p>
          )}
          {c.canWithdraw && (
            <details>
              <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-extrabold text-muted-strong [&::-webkit-details-marker]:hidden">
                Withdraw this consent
              </summary>
              <form action={withdrawConsent.bind(null, c.id)} className="flex flex-col gap-2">
                <p className="text-sm leading-relaxed">{c.withdrawExplain}</p>
                <button
                  type="submit"
                  className="flex min-h-12 items-center justify-center self-start rounded-full border-2 border-ink px-5 text-[15px] font-extrabold"
                >
                  Yes, withdraw it
                </button>
              </form>
            </details>
          )}
        </section>
      ))}
    </SettingsShell>
  );
}
