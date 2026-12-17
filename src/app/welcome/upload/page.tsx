import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { DRAFT_LABEL, pilotShareConsentText } from "@/content/legal";
import { getConfig } from "@/server/adapters";
import { isInProgress, loadLatestUpload } from "@/server/pilot";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { UploadForm } from "./UploadForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Share your report from CRC" };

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

  return (
    <AuthShell
      step={report ? undefined : "Step 2 of 2"}
      title={report ? "Share a newer report" : "Share your report from CRC"}
      intro="Upload the credit report CRC Credit Bureau gave you. Our team reads it and adds it to Cashara, usually within 2 working days."
      backHref={back}
    >
      <UploadForm
        defaultName={profile.data?.full_name ?? ""}
        consentText={pilotShareConsentText()}
        draftLabel={DRAFT_LABEL}
        testBuild={config.providers.bureau === "mock"}
      />
    </AuthShell>
  );
}
