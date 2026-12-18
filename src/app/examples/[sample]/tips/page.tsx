import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TabBar, type TabId } from "@/components/TabBar";
import { exampleTabHref } from "@/lib/tabs";
import { TipsView } from "@/components/tips/TipsView";
import { scoreFactors } from "@/domain/tips/factors";
import { say } from "@/i18n";
import { getLocale, getMessages } from "@/server/i18n";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";
import { exampleTips } from "@/server/tips";

type Props = { params: Promise<{ sample: string }>; searchParams: Promise<{ stage?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  const m = await getMessages();
  return {
    title: user
      ? say(m.examples.titled, { page: m.tipsScreen.metaTitle, name: user.firstName })
      : m.tipsScreen.metaTitle,
  };
}

export default async function ExampleTipsPage({ params, searchParams }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, { stage }, all, locale] = await Promise.all([
    loadSampleReport(user),
    searchParams,
    getMessages(),
    getLocale(),
  ]);
  const report = result.status === "found" ? result.report : null;
  const base = `/examples/${user.slug}`;
  const hrefFor = (t: TabId) => exampleTabHref(user.slug, t);

  return (
    <>
      <TipsView
        score={report?.score ?? null}
        stage={stage}
        base={`${base}/tips`}
        tips={exampleTips(report, user.goal, locale)}
        factors={scoreFactors(report, all.factors, all.report)}
        goal={user.goal}
        goalHref={null}
        hrefs={{ report: `${base}/report`, build: `/examples/${user.slug}/build` }}
        live={false}
        note={
          <p className="text-[13px] leading-relaxed text-muted">
            {say(all.examples.notRealGoal, { name: user.firstName })}
          </p>
        }
      />
      <TabBar active="tips" hrefFor={hrefFor} />
    </>
  );
}
