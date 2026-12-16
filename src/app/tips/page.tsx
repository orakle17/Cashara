import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OfflineNotice } from "@/components/OfflineNotice";
import { TabBar, type TabId } from "@/components/TabBar";
import { TipsView } from "@/components/tips/TipsView";
import { scoreFactors } from "@/domain/tips/factors";
import { GOALS } from "@/domain/tips/goals";
import { loadLatestReport } from "@/server/reports";
import { requireUser } from "@/server/session";
import { createAdminClient } from "@/server/supabase/admin";
import { createUserClient } from "@/server/supabase/server";
import { loadActiveGoal, loadTips, rebuildTips, tipsAreCurrent } from "@/server/tips";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Tips" };

type Props = { searchParams: Promise<{ stage?: string }> };

export default async function TipsPage({ searchParams }: Props) {
  const user = await requireUser();
  const supabase = await createUserClient();
  const stored = await loadLatestReport(supabase, user.id);
  if (!stored) redirect("/welcome/identity");
  if (!(await tipsAreCurrent(supabase, user.id))) {
    await rebuildTips(createAdminClient(), user.id).catch(() => undefined);
  }
  const [saved, goal, { stage }] = await Promise.all([
    loadTips(supabase, user.id),
    loadActiveGoal(supabase, user.id),
    searchParams,
  ]);
  const report = stored.status === "found" ? stored.report : null;
  const hrefFor = (t: TabId) =>
    t === "home"
      ? "/home"
      : t === "report"
        ? "/report"
        : t === "tips"
          ? "/tips"
          : `/soon?screen=${t}&from=me`;

  return (
    <>
      <OfflineNotice
        savedAt={report ? report.pulledAt : stored.status === "no_file" ? stored.checkedAt : ""}
      />
      <TipsView
        score={report?.score ?? null}
        stage={stage}
        base="/tips"
        tips={saved?.tips ?? []}
        factors={scoreFactors(report)}
        goal={goal ? GOALS[goal] : null}
        goalHref="/goal"
        hrefs={{ report: "/report", build: "/soon?screen=build&from=me" }}
        live
        note={
          <p className="text-[13px] leading-relaxed text-muted">
            Tips are made automatically from your report. The wording is a draft waiting for the
            team&apos;s approval.
          </p>
        }
      />
      <TabBar active="tips" hrefFor={hrefFor} />
    </>
  );
}
