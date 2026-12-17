import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { isOpenForSignUp } from "@/server/launch";
import { getSignedInUser } from "@/server/session";
import { readAuthEnv } from "@/server/supabase/env";
import { PhoneForm } from "./PhoneForm";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  if (await getSignedInUser()) redirect("/home");
  const open = await isOpenForSignUp();
  return (
    <AuthShell
      step="Step 1 of 2"
      title="Let’s get you signed in"
      intro="Use the phone number you'll keep. New here? This also creates your account."
      backHref="/"
    >
      {!open ? (
        <p className="rounded-[18px] bg-lemon px-4 py-3 text-[15px] leading-snug font-semibold">
          Cashara isn&apos;t open yet. We&apos;re finishing the last checks. You can still{" "}
          <Link href="/examples" className="font-extrabold text-brand-text underline">
            look at an example
          </Link>
          .
        </p>
      ) : readAuthEnv() ? (
        <PhoneForm />
      ) : (
        <p className="rounded-[18px] bg-lemon px-4 py-3 text-[15px] leading-snug font-semibold">
          Sign-in isn&apos;t switched on for this test build yet. You can still{" "}
          <Link href="/examples" className="font-extrabold text-brand-text underline">
            look at an example
          </Link>
          .
        </p>
      )}
      <p className="text-center text-[13px] leading-relaxed text-muted">
        Before you start, read our{" "}
        <Link href="/privacy" className="font-extrabold text-violet-text underline">
          privacy notice
        </Link>
        . We don&apos;t lend, and we never sell your data.
      </p>
    </AuthShell>
  );
}
