import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { findStaff, hasSecondStep } from "@/server/admin/staff";
import { createUserClient } from "@/server/supabase/server";
import { TwoStepForm } from "./TwoStepForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Two-step sign-in" };

export default async function TwoStepPage() {
  if (!(await findStaff())) redirect("/admin/sign-in");
  if (await hasSecondStep()) redirect("/admin/disputes");
  const { data } = await (await createUserClient()).auth.mfa.listFactors();
  const hasApp = (data?.totp.length ?? 0) > 0;
  return (
    <main className="flex flex-col gap-4 px-5 pt-10 pb-10">
      <p className="text-xs font-extrabold tracking-wide text-violet-text uppercase">
        Cashara team only
      </p>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        {hasApp ? "Type your code" : "Set up your authenticator app"}
      </h1>
      <p className="text-base leading-relaxed text-muted">
        {hasApp
          ? "Open your authenticator app and type the 6-digit code for Cashara."
          : "Team screens show people's personal data, so they need a second step. Install an authenticator app (for example Google Authenticator or Microsoft Authenticator) on your phone, then tap the button below."}
      </p>
      <TwoStepForm hasApp={hasApp} />
    </main>
  );
}
