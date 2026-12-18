import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExampleBadge } from "@/components/ExampleBadge";
import { GuidesCard } from "@/components/guides/GuidesCard";
import { NoFileSection, ScoreSection } from "@/components/home/HomeContent";
import { NextMoves } from "@/components/home/NextMoves";
import { Icon } from "@/components/Icon";
import { TabBar, type TabId } from "@/components/TabBar";
import { exampleTabHref } from "@/lib/tabs";
import { findSampleUser, loadSampleReport, SAMPLE_USERS } from "@/server/sample-users";
import { say } from "@/i18n";
import { getLocale, getMessages } from "@/server/i18n";
import { exampleTips } from "@/server/tips";

export const dynamicParams = false;

export function generateStaticParams() {
  return SAMPLE_USERS.map((u) => ({ sample: u.slug }));
}

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  const m = await getMessages();
  return {
    title: user
      ? say(m.examples.titled, { page: m.home.metaTitle, name: user.firstName })
      : m.home.metaTitle,
  };
}

export default async function HomePage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, all, locale] = await Promise.all([
    loadSampleReport(user),
    getMessages(),
    getLocale(),
  ]);
  const tips = exampleTips(result.status === "found" ? result.report : null, user.goal, locale);
  const tipsHref = `/examples/${user.slug}/tips`;

  const hrefFor = (t: TabId) => exampleTabHref(user.slug, t);

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-32">
        <h1 className="sr-only">{all.home.srTitle}</h1>
        <header className="flex h-[60px] items-center justify-between pl-1">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-10 items-center justify-center rounded-full bg-lilac text-base font-extrabold"
              aria-hidden="true"
            >
              {user.firstName[0]}
            </span>
            <span className="text-[17px] font-extrabold">
              {say(all.examples.hi, { name: user.firstName })}
            </span>
            <ExampleBadge />
          </div>
          <Link
            href={`/examples/${user.slug}/notifications`}
            prefetch={false}
            aria-label={all.home.notifications}
            className="flex size-11 items-center justify-center rounded-full bg-card"
          >
            <Icon name="bell" size={20} />
          </Link>
        </header>

        {result.status === "found" ? (
          <ScoreSection report={result.report} reportHref={`/examples/${user.slug}/report`}>
            <NextMoves tips={tips} tipsHref={tipsHref} />
          </ScoreSection>
        ) : (
          <>
            <NoFileSection
              startHref={`/examples/${user.slug}/build`}
              checkedAt={result.checkedAt}
            />
            <NextMoves tips={tips} tipsHref={tipsHref} />
          </>
        )}

        <GuidesCard />

        <p className="px-1 text-[13px] leading-relaxed text-muted">
          {say(all.examples.notReal, { name: user.firstName })}
        </p>
        <Link
          href="/examples"
          className="flex min-h-11 items-center px-1 text-[15px] font-extrabold text-brand-text"
        >
          {all.examples.pickAnother}
        </Link>
      </main>
      <TabBar active="home" hrefFor={hrefFor} />
    </>
  );
}
