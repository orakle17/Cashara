import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { getMessages } from "@/server/i18n";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).pages.offlineMeta };
}

export default async function OfflinePage() {
  const all = await getMessages();
  const m = all.pages;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-5 pb-10">
      <Logo />
      <span className="mt-6 flex size-16 items-center justify-center rounded-full bg-lemon">
        <Icon name="offline" size={30} />
      </span>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">{m.offlineTitle}</h1>
      <p className="text-base leading-relaxed text-muted">{m.offlineBody}</p>
      {/* A plain link reloads the page, which is what we want once the connection is back. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        {all.common.tryAgain}
      </a>
    </main>
  );
}
