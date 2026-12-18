import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OfflineNotice } from "@/components/OfflineNotice";
import { parseTab, ReportView } from "@/components/report/ReportView";
import { TabBar, type TabId } from "@/components/TabBar";
import { appTabHref } from "@/lib/tabs";
import { getConfig } from "@/server/adapters";
import { getMessages } from "@/server/i18n";
import { withdrawDispute } from "@/app/disputes/actions";
import { loadDisputes, markDisputeUpdatesRead } from "@/server/disputes";
import { StoppedUpdating } from "@/components/StoppedUpdating";
import { hasCurrentReportConsent } from "@/server/privacy";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).reportScreen.metaTitle };
}

type Props = { searchParams: Promise<{ tab?: string; open?: string; problem?: string }> };

export default async function ReportPage({ searchParams }: Props) {
  const user = await requireUser();
  const supabase = await createUserClient();
  const [stored, disputes, reportConsent, { tab, open, problem }, all] = await Promise.all([
    loadLatestReport(supabase, user.id),
    loadDisputes(supabase),
    hasCurrentReportConsent(supabase),
    searchParams,
    getMessages(),
  ]);
  if (!stored) redirect("/welcome/identity");
  const activeTab = parseTab(tab);
  if (activeTab === "disputes") await markDisputeUpdatesRead(supabase);
  const hrefFor = (t: TabId) => appTabHref(t);
  const dated = stored.status === "found" ? stored.report.pulledAt : stored.checkedAt;

  return (
    <>
      <OfflineNotice savedAt={dated} text={all.shared.offline} />
      {!reportConsent && (
        <div className="px-5 pt-3">
          <StoppedUpdating />
        </div>
      )}
      <ReportView
        stored={stored}
        tab={activeTab}
        open={open}
        base="/report"
        disputeHref={(kind, id) => `/disputes/new?${kind}=${id}`}
        disputes={disputes}
        withdrawAction={(id) => withdrawDispute.bind(null, id)}
        problem={problem === "withdraw" ? all.disputes.withdrawFailed : undefined}
        note={
          getConfig().providers.bureau === "mock" ? (
            <p className="px-1 text-[13px] leading-relaxed text-muted">{all.home.testBuild}</p>
          ) : undefined
        }
      />
      <TabBar active="report" hrefFor={hrefFor} />
    </>
  );
}
