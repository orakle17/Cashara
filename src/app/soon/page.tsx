import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { say } from "@/i18n";
import { getMessages } from "@/server/i18n";
import { findSampleUser } from "@/server/sample-users";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).pages.soonMeta };
}

type Props = { searchParams: Promise<{ screen?: string; from?: string }> };

/** Shown for a screen whose partner feature is switched off (Team admin → Switches). */
export default async function SoonPage({ searchParams }: Props) {
  const [{ screen, from }, all] = await Promise.all([searchParams, getMessages()]);
  const m = all.pages;
  const names: Record<string, string> = m.soonScreens;
  const name = (screen && screen !== "other" && names[screen]) || m.soonScreens.other;
  const user = from ? findSampleUser(from) : undefined;
  const back = user ? `/examples/${user.slug}` : from === "me" ? "/home" : "/";

  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pt-3 pb-10">
      <Link
        href={back}
        aria-label={all.common.back}
        className="-ml-2 flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="back" size={22} />
      </Link>
      <h1 className="text-[32px] leading-[1.1] font-extrabold tracking-[-1px]">
        {say(m.soonTitle, { screen: name })}
      </h1>
      <p className="text-base leading-relaxed text-muted">{m.soonBody}</p>
      <Link
        href={back}
        className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-extrabold text-ink"
      >
        {user
          ? say(m.backToPerson, { name: user.firstName })
          : from === "me"
            ? m.backToHome
            : m.backToStart}
      </Link>
    </main>
  );
}
