import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExampleBadge } from "@/components/ExampleBadge";
import { NoFileSection, ScoreSection } from "@/components/home/HomeContent";
import { NextMoves } from "@/components/home/NextMoves";
import { Icon } from "@/components/Icon";
import { TabBar, type TabId } from "@/components/TabBar";
import { findSampleUser, loadSampleReport, SAMPLE_USERS } from "@/server/sample-users";
import { exampleTips } from "@/server/tips";

export const dynamicParams = false;

export function generateStaticParams() {
  return SAMPLE_USERS.map((u) => ({ sample: u.slug }));
}

type Props = { params: Promise<{ sample: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  return { title: user ? `Home · ${user.firstName} (example)` : "Home" };
}

export default async function HomePage({ params }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const result = await loadSampleReport(user);
  const tips = exampleTips(result.status === "found" ? result.report : null, user.goal);
  const tipsHref = `/examples/${user.slug}/tips`;

  const hrefFor = (tab: TabId) =>
    tab === "home"
      ? `/examples/${user.slug}`
      : tab === "report" || tab === "tips"
        ? `/examples/${user.slug}/${tab}`
        : `/soon?screen=${tab}&from=${user.slug}`;

  return (
    <>
      <main className="flex flex-col gap-5 px-4 pb-32">
        <h1 className="sr-only">Home</h1>
        <header className="flex h-[60px] items-center justify-between pl-1">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-10 items-center justify-center rounded-full bg-lilac text-base font-extrabold"
              aria-hidden="true"
            >
              {user.firstName[0]}
            </span>
            <span className="text-[17px] font-extrabold">Hi, {user.firstName}</span>
            <ExampleBadge />
          </div>
          <Link
            href={`/soon?screen=notifications&from=${user.slug}`}
            prefetch={false}
            aria-label="Notifications"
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
              startHref={`/soon?screen=build&from=${user.slug}`}
              checkedAt={result.checkedAt}
            />
            <NextMoves tips={tips} tipsHref={tipsHref} />
          </>
        )}

        <p className="px-1 text-[13px] leading-relaxed text-muted">
          Example data from the credit bureau mock. {user.firstName} isn&apos;t a real person.
        </p>
        <Link
          href="/examples"
          className="flex min-h-11 items-center px-1 text-[15px] font-extrabold text-brand-text"
        >
          Pick another sample person
        </Link>
      </main>
      <TabBar active="home" hrefFor={hrefFor} />
    </>
  );
}
