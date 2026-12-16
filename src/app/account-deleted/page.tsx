import type { Metadata } from "next";
import Link from "next/link";
import { ClearSavedPages } from "./ClearSavedPages";

export const metadata: Metadata = { title: "Account deleted" };

export default function AccountDeletedPage() {
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-16 pb-10">
      <ClearSavedPages />
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        Your account has been deleted
      </h1>
      <p className="text-base leading-relaxed text-muted">
        We&apos;ve removed your data from Cashara and signed you out on this phone. Your credit
        report itself stays with CRC.
      </p>
      <p className="text-base leading-relaxed text-muted">
        Thank you for using Cashara. You&apos;re welcome back any time.
      </p>
      <Link
        href="/"
        className="mt-4 flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink"
      >
        Back to the start
      </Link>
    </main>
  );
}
