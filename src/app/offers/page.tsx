import { getFeatures } from "@/server/features";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OffersHome } from "@/components/offers/OffersHome";
import { TabBar, type TabId } from "@/components/TabBar";
import { fitProfile } from "@/domain/offers/eligibility";
import { appTabHref } from "@/lib/tabs";
import { getConfig } from "@/server/adapters";
import { getMessages } from "@/server/i18n";
import { homeExtras, loadApplications, loadProducts, loadRecentSearches } from "@/server/offers";
import { loadLatestReport } from "@/server/reports";
import { loadActiveGoal, loadTips } from "@/server/tips";
import { requireUser } from "@/server/session";
import { createUserClient } from "@/server/supabase/server";

// Depends on who is signed in: never cache or pre-build.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getMessages()).offerPages.metaOffers };
}

type Props = { searchParams: Promise<{ problem?: string }> };

export default async function OffersPage({ searchParams }: Props) {
  const user = await requireUser();
  if (!(await getFeatures()).offers) redirect("/soon?screen=offers&from=me");
  const supabase = await createUserClient();
  const [recent, applications, products, goal, saved, stored, { problem }, all] = await Promise.all(
    [
      loadRecentSearches(supabase),
      loadApplications(supabase),
      loadProducts(supabase),
      loadActiveGoal(supabase, user.id),
      loadTips(supabase, user.id),
      loadLatestReport(supabase, user.id),
      searchParams,
      getMessages(),
    ],
  );
  const problems: Record<string, string> = all.offerPages.problems;
  const extras = homeExtras(products, goal);
  const profile = fitProfile(stored?.status === "found" ? stored.report : null);
  return (
    <>
      <OffersHome
        base="/offers"
        recent={recent}
        applications={applications}
        goal={extras.goal}
        goalHref="/goal"
        latest={extras.latest}
        more={{
          tipsLeft: (saved?.tips ?? []).filter((t) => t.state !== "done").length,
          recordsToCheck: profile.recordsToCheck,
          hrefs: {
            tips: "/tips",
            disputes: "/report?tab=disputes",
            build: "/build",
          },
        }}
        problem={problem ? problems[problem] : undefined}
        note={
          getConfig().environment === "test" ? (
            <p className="px-1 text-[13px] leading-relaxed text-muted">
              {all.offerPages.testBuild}
            </p>
          ) : undefined
        }
      />
      <TabBar active="offers" hrefFor={(t: TabId) => appTabHref(t)} />
    </>
  );
}
