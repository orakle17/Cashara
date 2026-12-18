import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { DRAFT_LABEL, pilotShareConsentText } from "@/content/legal";
import { getMessages } from "@/server/i18n";
import { getConfig } from "@/server/adapters";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { UploadForm } from "./UploadForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).upload.metaTitle };
}

export default async function UploadPage() {
  const user = await requireUser();
  const config = getConfig();
  if (!config.reportRoutes.includes("upload")) notFound();
  const supabase = await createUserClient();
  const [upload, report, profile] = await Promise.all([
    loadLatestUpload(supabase),
    loadLatestReport(supabase, user.id),
    supabase.from("profiles").select("full_name").maybeSingle(),
  ]);
  if (upload && isInProgress(upload.status)) redirect("/welcome/waiting");
  const back = report
    ? "/settings"
    : config.reportRoutes.includes("bureau")
      ? "/welcome/identity"
      : undefined;

  const m = (await getMessages()).upload;
  return (
    <AuthShell
      step={report ? undefined : m.step}
      title={report ? m.titleNewer : m.title}
      intro={m.intro}
      backHref={back}
    >
      <UploadForm
        m={m}
        defaultName={profile.data?.full_name ?? ""}
        consentText={pilotShareConsentText()}
        draftLabel={DRAFT_LABEL}
        testBuild={config.providers.bureau === "mock"}
      />
    </AuthShell>
  );
}
