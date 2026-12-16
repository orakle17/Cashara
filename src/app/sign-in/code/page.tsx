import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { ExampleBadge } from "@/components/ExampleBadge";
import { formatPhone, formatTime } from "@/lib/format";
import { getConfig } from "@/server/adapters";
import { latestExampleText } from "@/server/example-inbox";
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

/** Test builds don't send real texts, so show the latest one here, clearly marked. */
async function ExampleInbox({ phone }: { phone: string }) {
  const data = await latestExampleText(phone);
  return (
    <section
      aria-label="Example inbox"
      className="flex flex-col gap-2 rounded-[18px] border-2 border-dashed border-violet bg-violet-light p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-extrabold">Example inbox</span>
        <ExampleBadge>Test build</ExampleBadge>
      </div>
      {data ? (
        <>
          <p className="text-[15px] leading-snug">{data.body}</p>
          <span className="text-xs font-semibold text-muted-strong">
            Received {formatTime(data.created_at)}
          </span>
        </>
      ) : (
        <p className="text-sm leading-snug text-muted-strong">
          No text yet. It can take a few seconds: refresh this page.
        </p>
      )}
      <p className="text-xs leading-snug text-muted-strong">
        No real text is sent while Cashara uses the SMS mock. Real users will get it on their phone.
      </p>
    </section>
  );
}
