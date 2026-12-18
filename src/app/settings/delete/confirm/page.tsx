import type { Metadata } from "next";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import Link from "next/link";
import { ExampleInbox } from "@/components/ExampleInbox";
import { formatPhone, normalisePhone } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { requireUser } from "@/server/session";
import { SettingsShell } from "../../Shell";
import { ConfirmDeleteForm } from "../forms";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).deleteScreen.codeMeta };
}

export default async function ConfirmDeletePage() {
  const user = await requireUser();
  const phone = normalisePhone(user.phone ?? "");
  const shown = phone ? formatPhone(phone).split(" ") : null;
  const all = await getMessages();
  const m = all.deleteScreen;
  return (
    <SettingsShell
      back="/settings/delete"
      backLabel={all.common.back}
      title={m.codeTitle}
      intro={say(m.codeIntro, {
        phone: shown ? `${shown[0]} ${shown[1]} ••• ${shown[3]}` : m.yourPhone,
      })}
    >
      {phone && getConfig().providers.sms === "mock" && <ExampleInbox phone={phone} />}
      <ConfirmDeleteForm m={m} />
      <Link
        href="/settings"
        className="flex min-h-11 items-center justify-center text-sm font-semibold text-muted"
      >
        {m.keep}
      </Link>
    </SettingsShell>
  );
}
