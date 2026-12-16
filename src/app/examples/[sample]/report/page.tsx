import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseTab, ReportView } from "@/components/report/ReportView";
import { TabBar, type TabId } from "@/components/TabBar";
import { exampleDisputes } from "@/server/disputes";
import { findSampleUser, loadSampleReport } from "@/server/sample-users";

type Props = {
  params: Promise<{ sample: string }>;
  searchParams: Promise<{ tab?: string; open?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = findSampleUser((await params).sample);
  return { title: user ? `Report · ${user.firstName} (example)` : "Report" };
}

export default async function ExampleReportPage({ params, searchParams }: Props) {
  const user = findSampleUser((await params).sample);
  if (!user) notFound();
  const [result, { tab, open }] = await Promise.all([loadSampleReport(user), searchParams]);
  const base = `/examples/${user.slug}`;
  const disputes =
    result.status === "found"
      ? exampleDisputes(result.report.accounts, result.report.pulledAt)
      : [];
  const hrefFor = (t: TabId) =>
    t === "home"
      ? base
      : t === "report" || t === "tips"
        ? `${base}/${t}`
        : `/soon?screen=${t}&from=${user.slug}`;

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
            Example data from the credit bureau mock. {user.firstName} isn&apos;t a real person, and
            these lenders are examples.
          </p>
        }
      />
      <TabBar active="report" hrefFor={hrefFor} />
    </>
  );
}
