import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ExampleInbox } from "@/components/ExampleInbox";
import { formatPhone } from "@/lib/format";
import { say } from "@/i18n";
import { getConfig } from "@/server/adapters";
import { getMessages } from "@/server/i18n";
import { pendingPhone } from "../actions";
import { CodeForm } from "./CodeForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).signIn.codeMetaTitle };
}

/** Hide the middle digits on screen: +234 803 ••• 4567. */
function masked(phone: string) {
  const parts = formatPhone(phone).split(" ");
  return `${parts[0]} ${parts[1]} ••• ${parts[3]}`;
}

export default async function CodePage() {
  const phone = await pendingPhone();
  if (!phone) redirect("/sign-in");
  const m = (await getMessages()).signIn;

  return (
    <AuthShell
      step={m.step}
      title={m.codeTitle}
      intro={say(m.codeIntro, { phone: masked(phone) })}
      backHref="/sign-in"
    >
      {getConfig().providers.sms === "mock" && <ExampleInbox phone={phone} />}
      <CodeForm m={m} />
      <Link
        href="/sign-in"
        className="flex min-h-11 items-center justify-center text-sm font-semibold text-muted"
      >
        {m.wrongNumber}
      </Link>
    </AuthShell>
  );
}
