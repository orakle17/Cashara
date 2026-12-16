import type { Metadata } from "next";
import Link from "next/link";
import { ExampleInbox } from "@/components/ExampleInbox";
import { formatPhone, normalisePhone } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { requireUser } from "@/server/session";
import { SettingsShell } from "../../Shell";
import { ConfirmDeleteForm } from "../forms";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Confirm deleting your account" };

export default async function ConfirmDeletePage() {
  const user = await requireUser();
  const phone = normalisePhone(user.phone ?? "");
  const shown = phone ? formatPhone(phone).split(" ") : null;
  return (
    <SettingsShell
      back="/settings/delete"
      backLabel="Back"
      title="Type your code"
      intro={`We texted a 6-digit code to ${shown ? `${shown[0]} ${shown[1]} ••• ${shown[3]}` : "your phone"}. Typing it deletes your account straight away.`}
    >
      {phone && getConfig().providers.sms === "mock" && <ExampleInbox phone={phone} />}
      <ConfirmDeleteForm />
      <Link
        href="/settings"
        className="flex min-h-11 items-center justify-center text-sm font-semibold text-muted"
      >
        Keep my account
      </Link>
    </SettingsShell>
  );
}
