import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseTab, ReportView } from "@/components/report/ReportView";
import { TabBar, type TabId } from "@/components/TabBar";
import { exampleTabHref } from "@/lib/tabs";
import { say } from "@/i18n";
import { exampleDisputes } from "@/server/disputes";
import { getMessages } from "@/server/i18n";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";

type Props = {
  params: Promise<{ sample: string }>;
  searchParams: Promise<{ tab?: string; open?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  const m = await getMessages();
  return {
    title: user
      ? say(m.examples.titled, { page: m.reportScreen.title, name: user.firstName })
      : m.reportScreen.title,
  };
}

export default async function ExampleReportPage({ params, searchParams }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, { tab, open }, all] = await Promise.all([
    loadSampleReport(user),
    searchParams,
    getMessages(),
  ]);
  const base = `/examples/${user.slug}`;
  const disputes =
    result.status === "found"
      ? exampleDisputes(result.report.accounts, result.report.pulledAt, all)
      : [];
  const hrefFor = (t: TabId) => exampleTabHref(user.slug, t);

  return (
    <>
      <ReportView
        stored={
          result.status === "found" ? result : { status: "no_file", checkedAt: result.checkedAt }
        }
        tab={parseTab(tab)}
        open={open}
        base={`${base}/report`}
        disputeHref={() => `${base}/report?tab=disputes`}
        disputes={disputes}
        note={
          <p className="px-1 text-[13px] leading-relaxed text-muted">
            {say(all.examples.notRealLenders, { name: user.firstName })}
          </p>
        }
      />
      <TabBar active="report" hrefFor={hrefFor} />
    </>
  );
}
