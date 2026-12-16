import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ExampleInbox } from "@/components/ExampleInbox";
import { formatPhone } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { pendingPhone } from "../actions";
import { CodeForm } from "./CodeForm";

export const metadata: Metadata = { title: "Enter your code" };

/** Hide the middle digits on screen: +234 803 ••• 4567. */
function masked(phone: string) {
  const parts = formatPhone(phone).split(" ");
  return `${parts[0]} ${parts[1]} ••• ${parts[3]}`;
}

export default async function CodePage() {
  const phone = await pendingPhone();
  if (!phone) redirect("/sign-in");

  return (
    <AuthShell
      step="Step 1 of 2"
      title="Enter your code"
      intro={`We texted a 6-digit code to ${masked(phone)}.`}
      backHref="/sign-in"
    >
      {getConfig().providers.sms === "mock" && <ExampleInbox phone={phone} />}
      <CodeForm />
      <Link
        href="/sign-in"
        className="flex min-h-11 items-center justify-center text-sm font-semibold text-muted"
      >
        Wrong number? Change it
      </Link>
    </AuthShell>
  );
}
