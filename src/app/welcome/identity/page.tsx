import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { Icon } from "@/components/Icon";
import { COMPANY_NAME, DRAFT_LABEL, reportPullConsentText } from "@/content/legal";
import { identityNumberInfo } from "@/lib/identity-number";
import { say } from "@/i18n";
import { getConfig } from "@/server/adapters";
import { getMessages } from "@/server/i18n";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { hasCurrentReportConsent } from "@/server/privacy";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { en } from "@/i18n/en";
import { IdentityForm } from "./IdentityForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).identity.metaTitle };
}

export default async function IdentityPage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  // Once there's a report, come back here only to turn the report consent back on.
  if ((await loadLatestReport(supabase, user.id)) && (await hasCurrentReportConsent(supabase))) {
    redirect("/home");
  }

  const config = getConfig();
  // A report the person shared is being read: show where it is instead.
  const upload = await loadLatestUpload(supabase);
  if (upload && (isInProgress(upload.status) || upload.status === "needs_new_file")) {
    redirect("/welcome/waiting");
  }
  if (!config.reportRoutes.includes("bureau")) redirect("/welcome/upload");
  const id = identityNumberInfo(config.identityNumber);
  const all = await getMessages();
  const m = all.identity;
  return (
    <AuthShell step={m.step} title={m.title} intro={say(m.intro, { id: id.short })}>
      <IdentityForm
        m={m}
        privacyLabel={all.common.privacyNotice}
        howToFind={config.identityNumber === "nin" ? m.howToFindNin : m.howToFindBvn}
        id={id}
        consentText={reportPullConsentText(config.identityNumber)}
        draftLabel={DRAFT_LABEL}
        mockHint={config.providers.bureau === "mock" ? m.mockHint : undefined}
      />
      {config.reportRoutes.includes("upload") && (
        <Link
          href="/welcome/upload"
          className="flex min-h-16 items-center gap-3 rounded-[18px] bg-lemon px-4 py-3 text-ink no-underline"
        >
          <span className="flex grow flex-col">
            <span className="text-[15px] font-extrabold">{m.haveReport}</span>
            <span className="text-[13px] leading-snug">
              {say(m.uploadInstead, { id: id.short })}
            </span>
          </span>
          <Icon name="chevron" size={18} strokeWidth={2.4} />
        </Link>
      )}
      <section
        id="how-we-keep-it-safe"
        className="flex flex-col gap-2 rounded-[18px] bg-page p-4 text-sm leading-relaxed"
      >
        <h2 className="text-[15px] font-extrabold">{say(m.safeTitle, { id: id.short })}</h2>
        <p>{m.safe1}</p>
        <p>{m.safe2}</p>
        <p>{say(m.safe3, { company: COMPANY_NAME })}</p>
        {all.language.consentNote !== en.language.consentNote && (
          <p className="text-[13px] text-muted">{all.language.consentNote}</p>
        )}
      </section>
    </AuthShell>
  );
}
