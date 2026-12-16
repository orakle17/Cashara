import type { Metadata } from "next";
import { SignInForm } from "./SignInForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Team sign-in" };

export default function StaffSignInPage() {
  return (
    <main className="flex flex-col gap-4 px-5 pt-10 pb-10">
      <p className="text-xs font-extrabold tracking-wide text-violet-text uppercase">
        Cashara team only
      </p>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">Team sign-in</h1>
      <p className="text-base leading-relaxed text-muted">
        Sign in with your work email and password. Next, you&apos;ll type a code from your
        authenticator app.
      </p>
      <SignInForm />
    </main>
  );
}
