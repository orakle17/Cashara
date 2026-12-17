import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { Icon } from "@/components/Icon";
import { COMPANY_NAME, DRAFT_LABEL, reportPullConsentText } from "@/content/legal";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { hasCurrentReportConsent } from "@/server/privacy";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { IdentityForm } from "./IdentityForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Find your credit report" };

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
  return (
    <AuthShell
      step="Step 2 of 2"
      title="Let’s find your credit report"
      intro={`We ask CRC Credit Bureau for it using your ${id.short}. It takes about a minute.`}
    >
      <IdentityForm
        id={id}
        consentText={reportPullConsentText(config.identityNumber)}
        draftLabel={DRAFT_LABEL}
        mockHint={
          config.providers.bureau === "mock"
            ? `the credit bureau is a mock. A number ending in 1 shows a mixed record, ending in 2 a thin file, anything else no credit file. Starting with 0 or 9 tests "not found" and "name doesn't match".`
            : undefined
        }
      />
      {config.reportRoutes.includes("upload") && (
        <Link
          href="/welcome/upload"
          className="flex min-h-16 items-center gap-3 rounded-[18px] bg-lemon px-4 py-3 text-ink no-underline"
        >
          <span className="flex grow flex-col">
            <span className="text-[15px] font-extrabold">Already have your report from CRC?</span>
            <span className="text-[13px] leading-snug">
              Upload it instead, without your {id.short}.
            </span>
          </span>
          <Icon name="chevron" size={18} strokeWidth={2.4} />
        </Link>
      )}
      <section
        id="how-we-keep-it-safe"
        className="flex flex-col gap-2 rounded-[18px] bg-page p-4 text-sm leading-relaxed"
      >
        <h2 className="text-[15px] font-extrabold">How we keep your {id.short} safe</h2>
        <p>We use it only to check it&apos;s you and to find your report at CRC Credit Bureau.</p>
        <p>
          We never store the full number: only a coded fingerprint and the last 4 digits, so you can
          see which one is linked.
        </p>
        <p>We don&apos;t lend, and we never sell your data. Cashara is run by {COMPANY_NAME}.</p>
      </section>
    </AuthShell>
  );
}
