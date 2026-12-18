import type { Metadata } from "next";
import { SignOutButton } from "@/components/SignOutButton";
import { GOALS } from "@/domain/tips/goals";
import { formatPhone, normalisePhone } from "@/lib/format";
import { identityNumberInfo } from "@/lib/identity-number";
import { getConfig } from "@/server/adapters";
import { loadIdType } from "@/server/disputes";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal } from "@/server/tips";
import { signOut } from "../sign-in/actions";
import { LinkRow, SettingsShell } from "./Shell";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const supabase = await createUserClient();
  const [profile, identity, goal, idType, waitlist] = await Promise.all([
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
  ]);
  const phone = normalisePhone(profile.data?.phone ?? user.phone ?? "");
  const id = identityNumberInfo(idType);

  return (
    <SettingsShell back="/home" backLabel="Back to Home" title="Settings">
      <section aria-labelledby="you" className="flex flex-col gap-1 rounded-3xl bg-card px-4 py-3">
        <h2 id="you" className="text-[17px] font-extrabold">
          You
        </h2>
        <dl className="flex flex-col">
          {[
            ["Name", profile.data?.full_name ?? "Not added yet"],
            ["Phone", phone ? formatPhone(phone) : "Not added yet"],
            // People in the pilot shared a report instead of giving an identity number.
            ...(identity.data?.id_last4 ? [[id.short, `Ends in ${identity.data.id_last4}`]] : []),
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col border-b border-divider py-2.5">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-[15px] font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>
        <LinkRow
          href="/goal"
          title="Your goal"
          sub={goal ? GOALS[goal].label : "Not chosen yet"}
          last
        />
        <p className="pt-1 text-[13px] leading-relaxed text-muted">
          Need to change your name or phone number? [How to contact Cashara: to be added.]
        </p>
      </section>

      <section aria-labelledby="privacy" className="flex flex-col rounded-3xl bg-card px-4 py-2">
        <h2 id="privacy" className="pt-1 text-[17px] font-extrabold">
          Privacy
        </h2>
        <LinkRow
          href="/settings/consents"
          title="Your consents"
          sub="What you've agreed to, and withdrawing it"
        />
        <LinkRow
          href="/settings/data"
          title="Your data"
          sub="See or download everything we hold about you"
        />
        {getConfig().reportRoutes.includes("upload") && (
          <LinkRow
            href="/welcome/upload"
            title="Share a newer report from CRC"
            sub="Upload the latest report CRC gave you"
          />
        )}
        {waitlist.data && (
          <LinkRow
            href="/build"
            title="Credit builder waiting list"
            sub="You're on it. Open Build to leave it."
          />
        )}
        <LinkRow href="/notifications" title="Notifications" sub="Updates and monthly reminders" />
        <LinkRow href="/guides" title="Money guides" sub="Short reads and calculators" />
        <LinkRow href="/privacy" title="Privacy notice" sub="How Cashara uses your data" />
        <LinkRow
          href="/settings/delete"
          title="Delete my account"
          sub="Remove your data from Cashara"
          last
        />
      </section>

      <SignOutButton action={signOut} />
    </SettingsShell>
  );
}
