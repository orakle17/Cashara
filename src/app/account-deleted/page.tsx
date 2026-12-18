import type { Metadata } from "next";
import Link from "next/link";
import { getMessages } from "@/server/i18n";
import { ClearSavedPages } from "./ClearSavedPages";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).pages.deletedMeta };
}

export default async function AccountDeletedPage() {
  const m = (await getMessages()).pages;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-16 pb-10">
      <ClearSavedPages />
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">{m.deletedTitle}</h1>
      <p className="text-base leading-relaxed text-muted">{m.deletedBody1}</p>
      <p className="text-base leading-relaxed text-muted">{m.deletedBody2}</p>
      <Link
        href="/"
        className="mt-4 flex min-h-[58px] w-full items-center justify-center rounded-full bg-brand px-6 text-[17px] font-extrabold text-ink"
      >
        {m.backToStart}
      </Link>
    </main>
  );
}
