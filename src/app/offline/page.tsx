import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "You're offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-5 pb-10">
      <Logo />
      <span className="mt-6 flex size-16 items-center justify-center rounded-full bg-lemon">
        <Icon name="offline" size={30} />
      </span>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        No internet connection
      </h1>
      <p className="text-base leading-relaxed text-muted">
        We can&apos;t reach Cashara right now. Check your data or Wi-Fi, then try again. Your last
        saved report will show here once offline saving arrives in a later milestone.
      </p>
      {/* A plain link reloads the page, which is what we want once the connection is back. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        Try again
      </a>
    </main>
  );
}
