import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { getMessages } from "@/server/i18n";
import { isOpenForSignUp } from "@/server/launch";
import { getSignedInUser } from "@/server/session";
import { readAuthEnv } from "@/server/supabase/env";
import { PhoneForm } from "./PhoneForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).signIn.metaTitle };
}

export default async function SignInPage() {
  if (await getSignedInUser()) redirect("/home");
  const [open, all] = await Promise.all([isOpenForSignUp(), getMessages()]);
  const m = all.signIn;
  return (
    <AuthShell step={m.step} title={m.title} intro={m.intro} backHref="/">
      {!open ? (
        <p className="rounded-[18px] bg-lemon px-4 py-3 text-[15px] leading-snug font-semibold">
          {m.notOpen}{" "}
          <Link href="/examples" className="font-extrabold text-brand-text underline">
            {all.common.seeExample}
          </Link>
          .
        </p>
      ) : readAuthEnv() ? (
        <PhoneForm m={m} />
      ) : (
        <p className="rounded-[18px] bg-lemon px-4 py-3 text-[15px] leading-snug font-semibold">
          {m.notSwitchedOn}{" "}
          <Link href="/examples" className="font-extrabold text-brand-text underline">
            {all.common.seeExample}
          </Link>
          .
        </p>
      )}
      <p className="text-center text-[13px] leading-relaxed text-muted">
        {m.beforeYouStart}{" "}
        <Link href="/privacy" className="font-extrabold text-violet-text underline">
          {m.privacyNoticeLower}
        </Link>
        {m.noLendNoSell}
      </p>
    </AuthShell>
  );
}
