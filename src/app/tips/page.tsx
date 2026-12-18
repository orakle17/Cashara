import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OfflineNotice } from "@/components/OfflineNotice";
import { TabBar, type TabId } from "@/components/TabBar";
import { appTabHref } from "@/lib/tabs";
import { TipsView } from "@/components/tips/TipsView";
import { scoreFactors } from "@/domain/tips/factors";
import { getMessages } from "@/server/i18n";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal, loadTips, rebuildTips, tipsAreCurrent } from "@/server/tips";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).tipsScreen.metaTitle };
}

type Props = { searchParams: Promise<{ stage?: string }> };

export default async function TipsPage({ searchParams }: Props) {
  const user = await requireUser();
  const supabase = await createUserClient();
  const stored = await loadLatestReport(supabase, user.id);
  if (!stored) redirect("/welcome/identity");
  if (!(await tipsAreCurrent(supabase, user.id))) {
    await rebuildTips(createAdminClient(), user.id).catch(() => undefined);
  }
  const [saved, goal, { stage }, all] = await Promise.all([
    loadTips(supabase, user.id),
    loadActiveGoal(supabase, user.id),
    searchParams,
    getMessages(),
  ]);
  const report = stored.status === "found" ? stored.report : null;
  const hrefFor = (t: TabId) => appTabHref(t);

  return (
    <>
      <OfflineNotice
        savedAt={report ? report.pulledAt : stored.status === "no_file" ? stored.checkedAt : ""}
        text={all.shared.offline}
      />
      <TipsView
        score={report?.score ?? null}
        stage={stage}
        base="/tips"
        tips={saved?.tips ?? []}
        factors={scoreFactors(report, all.factors, all.report)}
        goal={goal}
        goalHref="/goal"
        hrefs={{ report: "/report", build: "/build" }}
        live
        note={<p className="text-[13px] leading-relaxed text-muted">{all.tipsScreen.draftNote}</p>}
      />
      <TabBar active="tips" hrefFor={hrefFor} />
    </>
  );
}
