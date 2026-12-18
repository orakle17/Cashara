import type { Metadata } from "next";
import { LanguagePicker } from "@/components/LanguagePicker";
import { SignOutButton } from "@/components/SignOutButton";
import { say } from "@/i18n";

import { formatPhone, normalisePhone } from "@/lib/format";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { loadIdType } from "@/server/disputes";
import { getLocale, getMessages, pidginOffered, pidginReviewed } from "@/server/i18n";
import { requireUser } from "@/server/session";
import { chooseLanguage } from "../language-actions";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal } from "@/server/tips";
import { signOut } from "../sign-in/actions";
import { LinkRow, SettingsShell } from "./Shell";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).settings.metaTitle };
}

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const [profile, identity, goal, idType, waitlist, all, locale, offered, reviewed] =
    await Promise.all([
      supabase.from("profiles").select("full_name, phone").maybeSingle(),
      supabase
        .from("identity_checks")
        .select("id_last4")
        .eq("status", "verified")
        .limit(1)
        .maybeSingle(),
      loadActiveGoal(supabase, user.id),
      loadIdType(supabase),
      supabase.from("credit_builder_waitlist").select("id").maybeSingle(),
      getMessages(),
      getLocale(),
      pidginOffered(),
      pidginReviewed(),
    ]);
  const m = all.settings;
  const phone = normalisePhone(profile.data?.phone ?? user.phone ?? "");
  const id = identityNumberInfo(idType);

  return (
    <SettingsShell back="/home" backLabel={m.backToHome} title={m.title}>
      <section aria-labelledby="you" className="flex flex-col gap-1 rounded-3xl bg-card px-4 py-3">
        <h2 id="you" className="text-[17px] font-extrabold">
          {m.you}
        </h2>
        <dl className="flex flex-col">
          {[
            [m.name, profile.data?.full_name ?? m.notAdded],
            [m.phone, phone ? formatPhone(phone) : m.notAdded],
            // People in the pilot shared a report instead of giving an identity number.
            ...(identity.data?.id_last4
              ? [[id.short, say(m.endsIn, { last4: identity.data.id_last4 })]]
              : []),
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col border-b border-divider py-2.5">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-[15px] font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>
        <LinkRow
          href="/goal"
          title={m.goal}
          sub={goal ? all.goals[goal].label : m.goalNotChosen}
          last
        />
        <p className="pt-1 text-[13px] leading-relaxed text-muted">{m.changeDetails}</p>
      </section>

      {offered && (
        <section
          aria-labelledby="language"
          className="flex flex-col gap-2 rounded-3xl bg-card px-4 py-3"
        >
          <h2 id="language" className="text-[17px] font-extrabold">
            {all.language.title}
          </h2>
          <LanguagePicker
            current={locale}
            action={chooseLanguage}
            labels={all.language}
            draft={reviewed ? undefined : all.common.draftTranslation}
            back="/settings"
          />
          <p className="text-[13px] leading-relaxed text-muted">
            {locale === "pcm" && !reviewed ? all.language.draftNote : all.language.hint}
          </p>
        </section>
      )}

      <section aria-labelledby="privacy" className="flex flex-col rounded-3xl bg-card px-4 py-2">
        <h2 id="privacy" className="pt-1 text-[17px] font-extrabold">
          {m.privacy}
        </h2>
        <LinkRow href="/settings/consents" title={m.consents} sub={m.consentsSub} />
        <LinkRow href="/settings/data" title={m.data} sub={m.dataSub} />
        {getConfig().reportRoutes.includes("upload") && (
          <LinkRow href="/welcome/upload" title={m.newerReport} sub={m.newerReportSub} />
        )}
        {waitlist.data && <LinkRow href="/build" title={m.waitlist} sub={m.waitlistSub} />}
        <LinkRow href="/notifications" title={m.notifications} sub={m.notificationsSub} />
        <LinkRow href="/guides" title={m.guides} sub={m.guidesSub} />
        <LinkRow href="/privacy" title={m.privacyNotice} sub={m.privacyNoticeSub} />
        <LinkRow href="/settings/delete" title={m.delete} sub={m.deleteSub} last />
      </section>

      <SignOutButton action={signOut} label={all.common.signOut} />
    </SettingsShell>
  );
}
